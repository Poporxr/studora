import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { getFollowConnectionsPage } from "@/lib/mobile-follow-list";

export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const me = await prisma.user.findFirst({ where: { clerkId: clerkId! }, select: { id: true } });
    if (!me) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { userId: targetUserId } = await params;
    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor");
    const limit = Math.min(parseInt(searchParams.get("limit") || "30", 10) || 30, 50);

    const page = await getFollowConnectionsPage({
      targetUserId,
      direction: "following",
      viewerId: me.id,
      cursor,
      limit,
    });

    return NextResponse.json(page, {
      headers: { "Cache-Control": "private, max-age=15" },
    });
  } catch (error: unknown) {
    console.error("[mobile-user-following]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
