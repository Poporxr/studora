import { randomUUID } from "node:crypto";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import {
  AuthSyncConflictError,
  syncClerkUser,
  syncStudentProfile,
} from "@/lib/auth/sync-clerk-user";
import prisma from "@/lib/prisma";
import {
  StudentContentPolicyError,
  validateMatricNumberPolicy,
} from "@/lib/student-content-policy";

export const runtime = "nodejs";

// Mirrors the mobile /api/mobile/auth/complete-onboarding contract:
// - facultyId is derived server-side from the chosen department
// - levelId is optional
// - currentTermId is not accepted — the current term is looked up from the DB
type CompleteOnboardingPayload = {
  institutionId?: string;
  departmentId?: string;
  levelId?: string;
};

function normalize(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:complete-onboarding:${userId}`,
    limit: 8,
    message: "Too many onboarding attempts. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  let payload: CompleteOnboardingPayload;

  try {
    payload = (await request.json()) as CompleteOnboardingPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const institutionId = normalize(payload.institutionId);
  const departmentId = normalize(payload.departmentId);
  const levelId = normalize(payload.levelId);

  if (!institutionId || !departmentId) {
    return NextResponse.json(
      { error: "Institution and department are required." },
      { status: 400 },
    );
  }

  try {
    const [institution, department, level, currentTerm] = await Promise.all([
      prisma.institution.findFirst({
        where: {
          id: institutionId,
          deletedAt: null,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          shortName: true,
          type: true,
        },
      }),
      prisma.department.findFirst({
        where: {
          id: departmentId,
          deletedAt: null,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          facultyId: true,
          faculty: { select: { id: true, name: true } },
        },
      }),
      levelId
        ? prisma.academicLevel.findFirst({
            where: { id: levelId },
            select: { id: true, name: true },
          })
        : Promise.resolve(null),
      // Look up the current term for this institution from the DB —
      // the web onboarding no longer asks the user to pick a semester.
      prisma.academicTerm.findFirst({
        where: { universityId: institutionId, isCurrent: true },
        select: {
          id: true,
          name: true,
          session: true,
          semester: true,
        },
      }),
    ]);

    if (!institution || !department) {
      return NextResponse.json(
        { error: "Please choose a valid institution and department." },
        { status: 400 },
      );
    }

    if (levelId && !level) {
      return NextResponse.json(
        { error: "Please choose a valid academic level." },
        { status: 400 },
      );
    }

    const semesterLabel =
      currentTerm?.semester === 2 ? "Second Semester" : "First Semester";

    const academicProfile = {
      institution: institution.name,
      institutionShortName: institution.shortName,
      institutionId: institution.id,
      institutionType: institution.type,
      faculty: department.faculty?.name ?? null,
      facultyId: department.faculty?.id ?? null,
      department: department.name,
      departmentId: department.id,
      level: level?.name ?? null,
      levelId: level?.id ?? null,
      semester: currentTerm ? semesterLabel : null,
      semesterNumber: currentTerm?.semester ?? null,
      currentSession: currentTerm?.session ?? null,
      currentTerm: currentTerm?.name ?? null,
      currentTermId: currentTerm?.id ?? null,
    };

    const client = await clerkClient();
    const user = await client.users.getUser(userId);

    const updatedUser = await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        ...user.publicMetadata,
        onboardingComplete: true,
        academicProfile,
      },
      unsafeMetadata: {
        ...user.unsafeMetadata,
        onboardingComplete: true,
        academicProfile,
      },
    });

    const dbUser = await syncClerkUser(updatedUser);
    const rawMatricNumber =
      (typeof updatedUser.unsafeMetadata.matricNumber === "string" && updatedUser.unsafeMetadata.matricNumber) ||
      (typeof updatedUser.unsafeMetadata.matno === "string" && updatedUser.unsafeMetadata.matno) ||
      `STU-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
    const matricNumberValidation = validateMatricNumberPolicy(rawMatricNumber);

    if (matricNumberValidation) {
      if (!matricNumberValidation.ok) {
        return NextResponse.json(
          { error: matricNumberValidation.message },
          { status: 400 },
        );
      }

      await syncStudentProfile({
        userId: dbUser.id,
        universityId: academicProfile.institutionId,
        matricNumber: matricNumberValidation.value,
        faculty: academicProfile.faculty ?? undefined,
        facultyId: academicProfile.facultyId,
        department: academicProfile.department,
        departmentId: academicProfile.departmentId,
        level: academicProfile.level ?? undefined,
        levelId: academicProfile.levelId,
        semester: academicProfile.semester ?? undefined,
        semesterNumber: academicProfile.semesterNumber,
        currentTermId: academicProfile.currentTermId,
      });
    }

    return NextResponse.json({
      success: true,
      redirectTo: resolveRoleRedirect(user.publicMetadata.role),
    });
  } catch (error) {
    if (error instanceof AuthSyncConflictError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    if (error instanceof StudentContentPolicyError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    return NextResponse.json(
      { error: "Could not save your onboarding details." },
      { status: 500 },
    );
  }
}

function resolveRoleRedirect(role: unknown) {
  return role === "admin" ? "/admin/dashboard" : "/student/home";
}
