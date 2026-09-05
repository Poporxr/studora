import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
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

    const [page, totalCount] = await Promise.all([
      convex.query(api.comments.listByResourcePaginated, {
        resourceId,
        paginationOpts: {
          numItems,
          cursor: cursor || null,
        }
      }),
      // Only needed once, on the first page — the Postgres Resource.commentCount
      // denormalized counter is nudged by specific create/delete code paths and
      // can drift, so the post-detail screen's header count reads this instead.
      // Caught separately: this Convex function may not be deployed yet, and a
      // missing enhancement shouldn't take down comment loading entirely.
      cursor
        ? Promise.resolve(null)
        : convex.query(api.comments.getVisibleCommentCount, { resourceId }).catch((err) => {
            console.error("[mobile-comments-fetch] getVisibleCommentCount failed", err);
            return null;
          }),
    ]);

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    const commentIds = page.page.map((comment) => comment._id);
    const authorIds = [...new Set(page.page.map((comment) => comment.authorUserId))];
    const [likeSummaries, viewCounts, verifiedAuthorIds, subscriptionBadgeAuthorIds, replyCounts] = commentIds.length > 0
      ? await Promise.all([
          convex.query(api.commentReactions.getSummaryMany, { commentIds, userId: user?.id }),
          convex.query(api.commentViews.getSummaryMany, { commentIds }),
          getApprovedVerificationUserIds(authorIds),
          getProSubscriptionBadgeUserIds(authorIds),
          // Only top-level comments (no parentCommentId) show a reply count in the UI, but computing it for every listed comment is cheap and keeps this uniform.
          convex.query(api.comments.getReplyCountMany, { parentCommentIds: commentIds }),
        ])
      : [
          {} as Record<string, { count: number; viewerLiked: boolean }>,
          {} as Record<string, number>,
          new Set<string>(),
          new Set<string>(),
          {} as Record<string, number>,
        ];

    const comments = page.page.map((comment) => ({
      ...comment,
      likeCount: likeSummaries[comment._id]?.count ?? 0,
      viewerLiked: likeSummaries[comment._id]?.viewerLiked ?? false,
      viewCount: viewCounts[comment._id] ?? 0,
      isVerified: verifiedAuthorIds.has(comment.authorUserId),
      subscriptionBadge: subscriptionBadgeAuthorIds.has(comment.authorUserId),
      replyCount: replyCounts[comment._id] ?? 0,
    }));

    return NextResponse.json({
      comments,
      nextCursor: page.continueCursor,
      isDone: page.isDone,
      ...(totalCount !== null ? { totalCount } : {}),
    }, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-comments-fetch]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
