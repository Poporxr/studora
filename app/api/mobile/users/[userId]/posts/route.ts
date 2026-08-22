import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import { getMobileHomeFeedPage } from "@/lib/mobile-home-feed";
import prisma from "@/lib/prisma";

export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor");
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const { userId: targetUserId } = await params;

    const page = await getMobileHomeFeedPage({
      userId: user.id,
      studentUniversityId: user.studentProfile?.universityId,
      cursor,
      limit,
      tab: "user-posts",
      authorId: targetUserId,
    });

    return NextResponse.json(page, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-user-posts]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
