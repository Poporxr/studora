import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const resourceId = searchParams.get("resourceId");
    const cursor = searchParams.get("cursor");
    const numItems = parseInt(searchParams.get("limit") || "20", 10);

    if (!resourceId) {
      return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
    }

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Comment service is not configured." }, { status: 503 });
    }

    const page = await convex.query(api.comments.listByResourcePaginated, {
      resourceId,
      paginationOpts: {
        numItems,
        cursor: cursor || null,
      }
    });

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    const commentIds = page.page.map((comment) => comment._id);
    const authorIds = [...new Set(page.page.map((comment) => comment.authorUserId))];
    const [likeSummaries, viewCounts, verifiedAuthorIds] = commentIds.length > 0
      ? await Promise.all([
          convex.query(api.commentReactions.getSummaryMany, { commentIds, userId: user?.id }),
          convex.query(api.commentViews.getSummaryMany, { commentIds }),
          getApprovedVerificationUserIds(authorIds),
        ])
      : [{}, {}, new Set<string>()];

    const comments = page.page.map((comment) => ({
      ...comment,
      likeCount: likeSummaries[comment._id]?.count ?? 0,
      viewerLiked: likeSummaries[comment._id]?.viewerLiked ?? false,
      viewCount: viewCounts[comment._id] ?? 0,
      isVerified: verifiedAuthorIds.has(comment.authorUserId),
    }));

    return NextResponse.json({
      comments,
      nextCursor: page.continueCursor,
      isDone: page.isDone,
    }, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error: any) {
    console.error("[mobile-comments-fetch]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
