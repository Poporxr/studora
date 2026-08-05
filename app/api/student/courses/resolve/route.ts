import { NextResponse } from "next/server";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import { validateCourseCodePolicy, validateCourseTitlePolicy } from "@/lib/course-code-policy";
import { levenshteinDistance } from "@/lib/levenshtein";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

const courseSelect = {
  code: true,
  departmentId: true,
  id: true,
  isVerified: true,
  levelId: true,
  title: true,
} as const;

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:student-courses-resolve:${user.id}`,
    limit: 15,
    message: "Too many course requests. Try again shortly.",
    windowSeconds: 60,
  });
  if (limited) return limited;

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
  const existing = await prisma.course.findFirst({
    where: { code, deletedAt: null, isActive: true, universityId },
    select: courseSelect,
  });

  if (existing) {
    return NextResponse.json({
      course: existing,
      created: false,
      matchType: "existing",
    });
  }

  const candidates = await prisma.course.findMany({
    where: { deletedAt: null, isActive: true, universityId },
    select: courseSelect,
    take: 300,
  });
  const suggestions = candidates
    .map((candidate) => ({
      candidate,
      distance: levenshteinDistance(code, candidate.code),
    }))
    .filter(({ distance }) => distance > 0 && distance <= 1)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
    .map(({ candidate }) => candidate);

  const template = await prisma.courseTemplate.findUnique({ where: { code } });
  if (template) {
    const course = await prisma.course.upsert({
      where: { universityId_code: { code, universityId } },
      create: {
        code,
        creditUnits: template.creditUnits,
        departmentId: template.departmentId,
        description: template.description,
        facultyId: template.facultyId,
        isVerified: true,
        levelId: template.levelId,
        semester: template.semester,
        sourceTemplateId: template.id,
        title: template.title,
        universityId,
      },
      update: { deletedAt: null, isActive: true },
      select: courseSelect,
    });

    return NextResponse.json({
      course,
      created: true,
      matchType: "template",
      suggestions,
    });
  }

  if (!rawTitle.trim()) {
    return NextResponse.json({
      code,
      matchType: "needs_title",
      needsTitle: true,
      suggestions,
    });
  }

  const titleValidation = validateCourseTitlePolicy(rawTitle);
  if (!titleValidation.ok) {
    return NextResponse.json({ error: titleValidation.message }, { status: 400 });
  }

  const course = await prisma.course.upsert({
    where: { universityId_code: { code, universityId } },
    create: {
      code,
      createdById: user.id,
      departmentId: user.studentProfile?.departmentId ?? undefined,
      facultyId: user.studentProfile?.facultyId ?? undefined,
      isVerified: false,
      levelId: user.studentProfile?.levelId ?? undefined,
      title: titleValidation.value,
      universityId,
    },
    update: { deletedAt: null, isActive: true },
    select: courseSelect,
  });

  return NextResponse.json({
    course,
    created: true,
    matchType: "crowdsourced",
    suggestions,
  });
}
