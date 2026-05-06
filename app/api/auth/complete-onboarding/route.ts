import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  AuthSyncConflictError,
  syncClerkUser,
  syncStudentProfile,
} from "@/lib/auth/sync-clerk-user";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

type CompleteOnboardingPayload = {
  faculty?: string;
  facultyId?: string;
  department?: string;
  departmentId?: string;
  level?: string;
  levelId?: string;
  semester?: string | number;
};

function normalize(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let payload: CompleteOnboardingPayload;

  try {
    payload = (await request.json()) as CompleteOnboardingPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const facultyId = normalize(payload.facultyId);
  const departmentId = normalize(payload.departmentId);
  const levelId = normalize(payload.levelId);
  const normalizedSemester = normalize(payload.semester).toLowerCase();
  const semester =
    typeof payload.semester === "number"
      ? payload.semester
      : normalizedSemester.startsWith("second")
        ? 2
        : normalizedSemester.startsWith("first")
          ? 1
          : Number.parseInt(normalizedSemester, 10);

  if (!facultyId || !departmentId || !levelId || ![1, 2].includes(semester)) {
    return NextResponse.json(
      { error: "Faculty, department, level, and semester are required." },
      { status: 400 },
    );
  }

  try {
    const [faculty, department, level, currentTerm] = await Promise.all([
      prisma.faculty.findFirst({
        where: {
          id: facultyId,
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
          facultyId,
          deletedAt: null,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
        },
      }),
      prisma.academicLevel.findUnique({
        where: { id: levelId },
        select: {
          id: true,
          name: true,
        },
      }),
      prisma.academicTerm.findFirst({
        where: { isCurrent: true },
        select: {
          id: true,
          name: true,
          semester: true,
        },
      }),
    ]);

    if (!faculty || !department || !level) {
      return NextResponse.json(
        { error: "Please choose valid academic profile options." },
        { status: 400 },
      );
    }

    const semesterLabel =
      semester === 2 ? "Second Semester" : "First Semester";
    const academicProfile = {
      faculty: faculty.name,
      facultyId: faculty.id,
      department: department.name,
      departmentId: department.id,
      level: level.name,
      levelId: level.id,
      semester: semesterLabel,
      semesterNumber: semester,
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
    const matricNumber = normalize(
      updatedUser.unsafeMetadata.matricNumber ?? updatedUser.unsafeMetadata.matno,
    );

    if (matricNumber) {
      await syncStudentProfile({
        userId: dbUser.id,
        matricNumber,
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

    return NextResponse.json(
      { error: "Could not save your onboarding details." },
      { status: 500 },
    );
  }
}

function resolveRoleRedirect(role: unknown) {
  return role === "admin" ? "/admin/dashboard" : "/student/dashboard";
}
