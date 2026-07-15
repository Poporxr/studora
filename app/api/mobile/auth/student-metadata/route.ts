import { clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import {
  AuthSyncConflictError,
  syncClerkUser,
} from "@/lib/auth/sync-clerk-user";
import {
  StudentContentPolicyError,
  validateDisplayNamePart,
  validateMatricNumberPolicy,
} from "@/lib/student-content-policy";
import { requireMobileAuth } from "@/lib/mobile-auth";

export const runtime = "nodejs";

type StudentMetadataPayload = {
  matno?: string;
  firstName?: string;
  lastName?: string;
  agreed?: boolean;
};

export async function POST(request: Request) {
  const { userId, errorResponse } = await requireMobileAuth(request);

  if (errorResponse) {
    return errorResponse;
  }

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:mobile-student-metadata:${userId}`,
    limit: 8,
    message: "Too many profile setup attempts. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  let payload: StudentMetadataPayload;

  try {
    payload = (await request.json()) as StudentMetadataPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const matnoValidation = validateMatricNumberPolicy(
    typeof payload.matno === "string" ? payload.matno : "",
  );

  if (!matnoValidation.ok) {
    return NextResponse.json(
      { error: matnoValidation.message },
      { status: 400 },
    );
  }

  const matno = matnoValidation.value;
  let firstName: string | undefined;
  let lastName: string | undefined;

  if (typeof payload.firstName === "string") {
    const firstNameValidation = validateDisplayNamePart(payload.firstName, "First name");

    if (!firstNameValidation.ok) {
      return NextResponse.json({ error: firstNameValidation.message }, { status: 400 });
    }

    firstName = firstNameValidation.value;
  }

  if (typeof payload.lastName === "string") {
    const lastNameValidation = validateDisplayNamePart(payload.lastName, "Last name");

    if (!lastNameValidation.ok) {
      return NextResponse.json({ error: lastNameValidation.message }, { status: 400 });
    }

    lastName = lastNameValidation.value;
  }

  if ("agreed" in payload && payload.agreed !== true) {
    return NextResponse.json(
      { error: "Please agree to the Terms of Service and Privacy Policy to continue." },
      { status: 400 },
    );
  }

  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);

    if (firstName || lastName) {
      await client.users.updateUser(userId, {
        firstName: firstName ?? user.firstName ?? undefined,
        lastName: lastName ?? user.lastName ?? undefined,
      });
    }

    const updatedUser = await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        ...user.publicMetadata,
        role: "student",
        onboardingComplete: false,
      },
      unsafeMetadata: {
        ...user.unsafeMetadata,
        matno,
        matricNumber: matno,
        onboardingComplete: false,
        ...(payload.agreed === true ? { legalAccepted: true } : {}),
      },
    });
    const dbUser = await syncClerkUser(updatedUser);

    return NextResponse.json({ success: true, userId: dbUser.id });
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
      { error: "Could not update student profile metadata." },
      { status: 500 },
    );
  }
}
