import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { levenshteinDistance } from "@/lib/levenshtein";
import { validateCourseCodePolicy, validateCourseTitlePolicy } from "@/lib/course-code-policy";

const courseSelect = {
  id: true,
  code: true,
  title: true,
  isVerified: true,
  departmentId: true,
  levelId: true,
} as const;

/**
 * Safe "create if missing" course resolver — the single place Course rows get
 * created outside the admin panel. Two-pass by design so the common case
 * (code matches a global CourseTemplate, e.g. GST111) never forces the student
 * to type a title:
 *
 *   Pass 1: { code }              -> existing course, template-cloned course,
 *                                     or `{ needsTitle: true }` if it's a truly
 *                                     novel code with no template match.
 *   Pass 2: { code, title }       -> only reached after needsTitle — creates a
 *                                     crowdsourced, unverified Course.
 *
 * Near-duplicate codes (e.g. a typo of an existing course) are surfaced as
 * non-binding `suggestions`, never auto-substituted — course codes are dense
 * in edit-distance space (CSC101 vs CSC201 differ by one digit and are
 * genuinely different courses), so silently merging on a fuzzy match would be
 * a correctness bug, not a convenience.
 */
export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-courses-resolve:${clerkId}`,
      limit: 15,
      message: "Too many course requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: {
        id: true,
        studentProfile: { select: { universityId: true, facultyId: true, departmentId: true, levelId: true } },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const universityId = user.studentProfile?.universityId;
    if (!universityId) {
      return NextResponse.json(
        { error: "Complete onboarding before adding a course." },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => null);
    const rawCode = typeof body?.code === "string" ? body.code : "";
    const rawTitle = typeof body?.title === "string" ? body.title : "";

    const codeValidation = validateCourseCodePolicy(rawCode);
    if (!codeValidation.ok) {
      return NextResponse.json({ error: codeValidation.message }, { status: 400 });
    }
    const code = codeValidation.value;

    // 1. Exact match — the common case for any course that already exists.
    const existing = await prisma.course.findFirst({
      where: { universityId, code, isActive: true, deletedAt: null },
      select: courseSelect,
    });
    if (existing) {
      return NextResponse.json({ course: existing, created: false, matchType: "existing" });
    }

    // Fuzzy suggestions (informational only — never auto-selected) computed
    // once, reused for whichever creation path below actually fires.
    const candidates = await prisma.course.findMany({
      where: { universityId, isActive: true, deletedAt: null },
      select: courseSelect,
      take: 300,
    });
    const suggestions = candidates
      .map((candidate) => ({ candidate, distance: levenshteinDistance(code, candidate.code) }))
      .filter(({ distance }) => distance > 0 && distance <= 1)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3)
      .map(({ candidate }) => candidate);

    // 2. Template match — clone the global CourseTemplate into a real,
    // verified Course for this university. Upsert makes this race-safe if two
    // students resolve the same new code at the same moment.
    const template = await prisma.courseTemplate.findUnique({ where: { code } });
    if (template) {
      const course = await prisma.course.upsert({
        where: { universityId_code: { universityId, code } },
        create: {
          universityId,
          code,
          title: template.title,
          description: template.description,
          creditUnits: template.creditUnits,
          semester: template.semester,
          facultyId: template.facultyId,
          departmentId: template.departmentId,
          levelId: template.levelId,
          isVerified: true,
          sourceTemplateId: template.id,
        },
        // If a course with this code was previously soft-deleted, revive it
        // rather than silently returning the still-deleted row (the unique
        // constraint on [universityId, code] means the upsert would otherwise
        // match that dead row and no-op).
        update: { deletedAt: null, isActive: true },
        select: courseSelect,
      });
      return NextResponse.json({ course, created: true, matchType: "template", suggestions });
    }

    // 3. No template — this is a genuinely new/crowdsourced course. Requires a
    // title; if absent, tell the client to prompt for one and call again.
    if (!rawTitle.trim()) {
      return NextResponse.json({ needsTitle: true, code, matchType: "needs_title", suggestions });
    }

    const titleValidation = validateCourseTitlePolicy(rawTitle);
    if (!titleValidation.ok) {
      return NextResponse.json({ error: titleValidation.message }, { status: 400 });
    }

    const course = await prisma.course.upsert({
      where: { universityId_code: { universityId, code } },
      create: {
        universityId,
        code,
        title: titleValidation.value,
        isVerified: false,
        createdById: user.id,
        // A student crowdsourcing a brand-new code is almost always doing so
        // for their own department/level — default to it instead of leaving
        // the course unclassified (previously always null here, which broke
        // level-based course filtering for every crowdsourced course).
        facultyId: user.studentProfile?.facultyId ?? undefined,
        departmentId: user.studentProfile?.departmentId ?? undefined,
        levelId: user.studentProfile?.levelId ?? undefined,
      },
      // Same soft-delete revival reasoning as the template branch above.
      update: { deletedAt: null, isActive: true },
      select: courseSelect,
    });

    return NextResponse.json({ course, created: true, matchType: "crowdsourced", suggestions });
  } catch (error) {
    console.error("[mobile-courses-resolve]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
