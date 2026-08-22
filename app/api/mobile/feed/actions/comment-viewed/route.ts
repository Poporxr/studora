import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const payload = await request.json();
    const commentIds = payload.commentIds as Id<"comments">[];

    if (!commentIds || !Array.isArray(commentIds) || commentIds.length === 0) {
      return NextResponse.json({ error: "commentIds array is required." }, { status: 400 });
    }

    const convex = getConvexClient();
    if (!convex) return NextResponse.json({ error: "View service is not configured." }, { status: 503 });

    await convex.mutation(api.commentViews.trackViews, {
      commentIds,
      userId: user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-comment-viewed]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
