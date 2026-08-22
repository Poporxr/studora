import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

/**
 * Backs the profile screen's Comments tab — every comment a user has
 * authored, newest first, with just enough resource context (title, course)
 * for the client to link back to the post the comment was made on.
 * `listByAuthorPaginated` isn't status-filtered at the Convex index level
 * (no `by_author_status_created` index exists), so hidden/deleted comments
 * are filtered out here instead — acceptable for a "my own comments" list
 * where that's rare, without needing a schema/index change.
 */
export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const { userId } = await params;
    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor");
    const numItems = Math.min(parseInt(searchParams.get("limit") || "20", 10) || 20, 50);

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Comment service is not configured." }, { status: 503 });
    }

    const page = await convex.query(api.comments.listByAuthorPaginated, {
      authorUserId: userId,
      paginationOpts: { numItems, cursor: cursor || null },
    });

    const visible = page.page.filter((comment) => comment.status === "visible");
    const resourceIds = [...new Set(visible.map((comment) => comment.resourceId))];

    const resources = resourceIds.length > 0
      ? await prisma.resource.findMany({
          where: { id: { in: resourceIds } },
          select: { id: true, title: true, course: { select: { code: true } } },
        })
      : [];
    const resourceById = new Map(resources.map((r) => [r.id, r]));

    const comments = visible.map((comment) => {
      const resource = resourceById.get(comment.resourceId);
      return {
        id: comment._id,
        body: comment.body,
        createdAt: comment.createdAt,
        resource: resource ? { id: resource.id, title: resource.title, courseCode: resource.course?.code ?? null } : null,
      };
    });

    return NextResponse.json({
      comments,
      nextCursor: page.continueCursor,
      isDone: page.isDone,
    }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error: unknown) {
    console.error("[mobile-user-comments]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
