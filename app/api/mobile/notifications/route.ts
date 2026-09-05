import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import prisma from "@/lib/prisma";

function getMetadataObject(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function getString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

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

    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        title: true,
        body: true,
        type: true,
        eventType: true,
        status: true,
        actionUrl: true,
        actorUserId: true,
        profileUrl: true,
        profileImageUrl: true,
        metadata: true,
        createdAt: true,
      }
    });

    const actorIds = [
      ...new Set(
        notifications
          .map((notification) => {
            const metadata = getMetadataObject(notification.metadata);
            return notification.actorUserId ?? getString(metadata.actorId);
          })
          .filter(Boolean)
      ),
    ] as string[];
    const [actors, actorImageUrls, actorSubscriptionBadgeIds] = actorIds.length > 0
      ? await Promise.all([
          prisma.user.findMany({
            where: { id: { in: actorIds } },
            select: { id: true, imageUrl: true },
          }),
          getLatestProfileImageUrls(actorIds),
          getProSubscriptionBadgeUserIds(actorIds),
        ])
      : [[], new Map<string, string>(), new Set<string>()] as const;
    const actorById = new Map(actors.map((actor) => [actor.id, actor]));

    const serialized = notifications.map((notification) => {
      const metadata = getMetadataObject(notification.metadata);
      const actorId = notification.actorUserId ?? getString(metadata.actorId);
      const actor = actorId ? actorById.get(actorId) : null;
      const profileUrl = notification.profileUrl ?? getString(metadata.profileUrl) ?? (actorId ? `/student/user-profile/${actorId}` : null);
      const profileImageUrl =
        notification.profileImageUrl ??
        getString(metadata.profileImageUrl) ??
        (actor
          ? getResolvedProfileImageUrl({
              fallbackUrl: actor.imageUrl,
              latestImageUrls: actorImageUrls,
              userId: actor.id,
            })
          : null);

      return {
        ...notification,
        actorUserId: actorId,
        profileImageUrl,
        profileUrl,
        subscriptionBadge: actorId ? actorSubscriptionBadgeIds.has(actorId) : false,
      };
    });

    return NextResponse.json({ notifications: serialized });
  } catch (error: unknown) {
    console.error("[mobile-notifications-get]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
