import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import {
  AuthSyncConflictError,
  syncClerkUser,
} from "@/lib/auth/sync-clerk-user";

export const runtime = "nodejs";

type StudentMetadataPayload = {
  matno?: string;
};

function normalizeMatricNumber(value: unknown) {
  return typeof value === "string"
    ? value.replace(/\s+/g, "").trim().toUpperCase()
    : "";
}

function isEmailLike(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:student-metadata:${userId}`,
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

  const matno = normalizeMatricNumber(payload.matno);

  if (!matno) {
    return NextResponse.json(
      { error: "Matric number is required." },
      { status: 400 },
    );
  }

  if (isEmailLike(matno)) {
    return NextResponse.json(
      { error: "Enter your matric number, not an email address." },
      { status: 400 },
    );
  }

  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);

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

    return NextResponse.json(
      { error: "Could not update student profile metadata." },
      { status: 500 },
    );
  }
}
