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

type CompleteOnboardingPayload = {
  institutionId?: string;
  faculty?: string;
  facultyId?: string;
  department?: string;
  departmentId?: string;
  level?: string;
  levelId?: string;
  currentTermId?: string;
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
  const facultyId = normalize(payload.facultyId);
  const departmentId = normalize(payload.departmentId);
  const levelId = normalize(payload.levelId);
  const currentTermId = normalize(payload.currentTermId);

  if (!institutionId || !facultyId || !departmentId || !levelId || !currentTermId) {
    return NextResponse.json(
      { error: "Institution, faculty, department, level, and session are required." },
      { status: 400 },
    );
  }

  try {
    const [institution, faculty, department, level, currentTerm] = await Promise.all([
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
      prisma.faculty.findFirst({
        where: {
          id: facultyId,
          universityId: institutionId,
          deletedAt: null,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
        },
      }),
      prisma.department.findFirst({
        where: {
          id: departmentId,
          universityId: institutionId,
          facultyId,
          deletedAt: null,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
        },
      }),
      prisma.academicLevel.findFirst({
        where: {
          id: levelId,
          universityId: institutionId,
        },
        select: {
          id: true,
          name: true,
        },
      }),
      prisma.academicTerm.findFirst({
        where: {
          id: currentTermId,
          universityId: institutionId,
        },
        select: {
          id: true,
          name: true,
          session: true,
          semester: true,
        },
      }),
    ]);

    if (!institution || !faculty || !department || !level || !currentTerm) {
      return NextResponse.json(
        { error: "Please choose valid academic profile options." },
        { status: 400 },
      );
    }

    const semesterLabel =
      currentTerm.semester === 2 ? "Second Semester" : "First Semester";
    const academicProfile = {
      institution: institution.name,
      institutionShortName: institution.shortName,
      institutionId: institution.id,
      institutionType: institution.type,
      faculty: faculty.name,
      facultyId: faculty.id,
      department: department.name,
      departmentId: department.id,
      level: level.name,
      levelId: level.id,
      semester: semesterLabel,
      semesterNumber: currentTerm.semester,
      currentSession: currentTerm.session,
      currentTerm: currentTerm.name,
      currentTermId: currentTerm.id,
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
      updatedUser.unsafeMetadata.matricNumber ?? updatedUser.unsafeMetadata.matno;
    const matricNumberValidation =
      typeof rawMatricNumber === "string"
        ? validateMatricNumberPolicy(rawMatricNumber)
        : null;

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
        faculty: academicProfile.faculty,
        facultyId: academicProfile.facultyId,
        department: academicProfile.department,
        departmentId: academicProfile.departmentId,
        level: academicProfile.level,
        levelId: academicProfile.levelId,
        semester: academicProfile.semester,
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
