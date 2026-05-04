import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
  AuthSyncConflictError,
  syncClerkUser,
  syncStudentProfile,
} from "@/lib/auth/sync-clerk-user";

export const runtime = "nodejs";

type CompleteOnboardingPayload = {
  faculty?: string;
  department?: string;
  level?: string;
  semester?: string;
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

  const academicProfile = {
    faculty: normalize(payload.faculty),
    department: normalize(payload.department),
    level: normalize(payload.level),
    semester: normalize(payload.semester),
  };

  if (
    !academicProfile.faculty ||
    !academicProfile.department ||
    !academicProfile.level ||
    !academicProfile.semester
  ) {
    return NextResponse.json(
      { error: "Faculty, department, level, and semester are required." },
      { status: 400 },
    );
  }

  try {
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
        department: academicProfile.department,
        level: academicProfile.level,
        semester: academicProfile.semester,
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
