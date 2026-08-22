import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";

/**
 * Toggles ResourceBookmark — the same model backing the web app's course
 * pages, course "Saved" actions, and the mobile Personal Vault's Bookmarks
 * tab (GET /api/mobile/me/bookmarks). Deliberately separate from
 * PostBookmark, which backs the mobile/web social feed's own bookmark
 * button (GET /api/mobile/feed reads/writes PostBookmark) — these are two
 * distinct, pre-existing product features, not duplicates.
 */
export async function POST(
  request: Request,
  props: { params: Promise<{ resourceId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-resource-bookmark:${clerkId}`,
      limit: 60,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const resourceId = params.resourceId;

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: { id: true }
    });

    if (!resource) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    const existingBookmark = await prisma.resourceBookmark.findUnique({
      where: {
        userId_resourceId: {
          userId: user.id,
          resourceId,
        },
      },
      select: { id: true }
    });

    if (existingBookmark) {
      await prisma.$transaction([
        prisma.resourceBookmark.delete({ where: { id: existingBookmark.id } }),
        prisma.resource.updateMany({
          where: { id: resourceId, bookmarkCount: { gt: 0 } },
          data: { bookmarkCount: { decrement: 1 } }
        }),
      ]);
      return NextResponse.json({ bookmarked: false });
    }

    await prisma.$transaction([
      prisma.resourceBookmark.create({
        data: { userId: user.id, resourceId }
      }),
      prisma.resource.update({
        where: { id: resourceId },
        data: { bookmarkCount: { increment: 1 } }
      }),
    ]);
    return NextResponse.json({ bookmarked: true });
  } catch (error: unknown) {
    console.error("[mobile-resource-bookmark]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
