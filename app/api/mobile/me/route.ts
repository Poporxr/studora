import { NextResponse } from "next/server";
import { UserStatus } from "@/app/generated/prisma/client";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

/**
 * Resolves the caller's own internal Postgres User.id. Before this existed,
 * the only place that id was ever returned to the mobile client was the
 * onboarding response, cached client-side in Clerk's unsafeMetadata — which
 * breaks for any account that onboarded before that caching was added (or
 * whose metadata was cleared). This gives the client a reliable way to
 * resolve its own id on demand instead of depending entirely on that cache.
 */
export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: {
        id: true,
        status: true,
        studentProfile: { select: { universityId: true } },
      }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Clerk's onboardingComplete flag can end up true with no matching
    // StudentProfile row (e.g. a client bug wiping unsafeMetadata mid-flow
    // before the backend read the matric number it needed) — `onboarded`
    // lets the client detect and recover from that mismatch instead of being
    // stuck on a broken account.
    const accountStatus =
      user.status === UserStatus.SUSPENDED
        ? "SUSPENDED"
        : user.status === UserStatus.DEACTIVATED
          ? "DEACTIVATED"
          : "ACTIVE";
    const suspensionNotification =
      accountStatus === "SUSPENDED"
        ? await prisma.notification.findFirst({
            orderBy: { createdAt: "desc" },
            select: { body: true, metadata: true },
            where: {
              title: "Account suspended",
              type: "SYSTEM",
              userId: user.id,
            },
          })
        : null;
    const metadata =
      suspensionNotification?.metadata &&
      typeof suspensionNotification.metadata === "object" &&
      !Array.isArray(suspensionNotification.metadata)
        ? suspensionNotification.metadata as Record<string, unknown>
        : {};
    const suspensionReason =
      typeof metadata.reason === "string" && metadata.reason.trim()
        ? metadata.reason.trim()
        : suspensionNotification?.body?.replace(/^.*?Reason:\s*/i, "").trim() || null;

    return NextResponse.json({
      accountStatus,
      id: user.id,
      onboarded: Boolean(user.studentProfile?.universityId),
      suspensionReason,
    });
  } catch (error: unknown) {
    console.error("[mobile-me]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
