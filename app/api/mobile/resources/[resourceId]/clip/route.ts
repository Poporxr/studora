import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { SavedItemType } from "@/app/generated/prisma/client";

/**
 * Toggles SavedItem for a resource (GET /api/mobile/me/clipped reads this
 * table). SavedItem is polymorphic (resource | blogPost | update | tool
 * result | external link) but this endpoint only ever writes itemType
 * RESOURCE — the mobile app has no blog/update reading surfaces yet, so
 * clipping those isn't wired up anywhere in the product.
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
      key: `studora:ratelimit:mobile-resource-clip:${clerkId}`,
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
      select: { id: true, title: true }
    });

    if (!resource) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    const existing = await prisma.savedItem.findFirst({
      where: {
        userId: user.id,
        resourceId,
        itemType: SavedItemType.RESOURCE,
        deletedAt: null,
      },
      select: { id: true }
    });

    if (existing) {
      await prisma.savedItem.delete({ where: { id: existing.id } });
      return NextResponse.json({ clipped: false });
    }

    await prisma.savedItem.create({
      data: {
        userId: user.id,
        resourceId,
        itemType: SavedItemType.RESOURCE,
        title: resource.title,
      }
    });
    return NextResponse.json({ clipped: true });
  } catch (error: unknown) {
    console.error("[mobile-resource-clip]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
