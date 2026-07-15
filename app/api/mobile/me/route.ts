import { NextResponse } from "next/server";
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
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ id: user.id });
  } catch (error: any) {
    console.error("[mobile-me]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
