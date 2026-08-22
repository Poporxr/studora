import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { UserStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export async function requireMobileAuth(request: Request) {
  const secret = request.headers.get("x-mobile-secret");

  if (!process.env.MOBILE_APP_SECRET || secret !== process.env.MOBILE_APP_SECRET) {
    return {
      userId: null,
      errorResponse: NextResponse.json({ error: "Forbidden: Invalid or missing mobile app secret." }, { status: 403 }),
    };
  }

  const { userId } = await auth();

  if (!userId) {
    return {
      userId: null,
      errorResponse: NextResponse.json({ error: "Unauthorized: Invalid or missing user session." }, { status: 401 }),
    };
  }

  return { userId, errorResponse: null };
}

export async function requireMobileActiveUser(request: Request) {
  const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
  if (errorResponse) return { userId: clerkId, errorResponse };

  const user = await prisma.user.findFirst({
    where: { clerkId: clerkId!, deletedAt: null },
    select: { id: true, status: true },
  });

  if (!user) {
    return {
      userId: clerkId,
      errorResponse: NextResponse.json({ error: "User not found." }, { status: 404 }),
    };
  }

  if (user.status === UserStatus.SUSPENDED) {
    return {
      userId: clerkId,
      errorResponse: NextResponse.json(
        { accountStatus: "SUSPENDED", error: "Your account is suspended. Submit an appeal from the account status screen." },
        { status: 403 },
      ),
    };
  }

  if (user.status === UserStatus.DEACTIVATED) {
    return {
      userId: clerkId,
      errorResponse: NextResponse.json(
        { accountStatus: "DEACTIVATED", error: "This account is deactivated." },
        { status: 403 },
      ),
    };
  }

  return { userId: clerkId, errorResponse: null };
}

/**
 * Same auth check as requireMobileAuth, but also resolves the full internal
 * user record (with studentProfile) needed by the shared AI-context helpers
 * (resolveResourceAiContext, retrieveResourceAiContext, getAccessibleStudentResource)
 * that the website's student routes already use -- so mobile Sage endpoints
 * can reuse that logic directly instead of duplicating it.
 */
export async function requireMobileStudentUser(request: Request) {
  const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
  if (errorResponse) return { errorResponse, user: null };

  const user = await prisma.user.findFirst({
    where: { clerkId: clerkId!, deletedAt: null },
    include: { studentProfile: true },
  });

  if (!user) {
    return {
      errorResponse: NextResponse.json({ error: "User not found." }, { status: 404 }),
      user: null,
    };
  }

  return { errorResponse: null, user };
}
