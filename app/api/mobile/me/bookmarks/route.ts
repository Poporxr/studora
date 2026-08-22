import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { getMobileBookmarkedResources } from "@/lib/mobile-home-feed";

/**
 * The mobile Personal Vault's "Bookmarks" tab mirrors the web app's own
 * dedicated Bookmarks page (student-bookmarks-data.ts) — social feed posts
 * saved via the bookmark button, backed by PostBookmark. Course-page
 * "Saved" resources are a separate feature (ResourceBookmark) and are
 * deliberately not included here; see the Clipped tab / course resource
 * pages for those instead.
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

    const bookmarks = await getMobileBookmarkedResources(user.id);

    return NextResponse.json({ bookmarks });
  } catch (error: unknown) {
    console.error("[mobile-me-bookmarks]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
