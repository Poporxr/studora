import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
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

    return NextResponse.json({
      comments: page.page,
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
