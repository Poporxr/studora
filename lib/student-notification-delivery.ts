import { ConvexHttpClient } from "convex/browser";

import type { Prisma, UpdateType, NotificationEventType } from "@/app/generated/prisma/client";
import { api } from "@/convex/_generated/api";
import { sendPushNotificationToUser } from "@/lib/mobile-push-notifications";
import prisma from "@/lib/prisma";

type PushDeliverySummary = {
  failed: number;
  sent: number;
};

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

function sanitizeActionUrl(actionUrl?: string) {
  if (!actionUrl || actionUrl.startsWith("/student/updates")) {
    return undefined;
  }

  return actionUrl;
}

export async function createStudentNotification({
  actionUrl,
  actorUserId,
  eventType,
  profileImageUrl,
  profileUrl,
  body,
  metadata,
  pushEnabled = true,
  title,
  type,
  userId,
}: {
  actionUrl?: string;
  actorUserId?: string;
  eventType?: NotificationEventType;
  profileImageUrl?: string | null;
  profileUrl?: string;
  body?: string;
  metadata?: Prisma.InputJsonValue;
  pushEnabled?: boolean;
  title: string;
  type: UpdateType;
  userId: string;
}) {
  const safeActionUrl = sanitizeActionUrl(actionUrl);
  const notification = await prisma.notification.create({
    data: {
      actionUrl: safeActionUrl,
      actorUserId,
      eventType,
      profileImageUrl,
      profileUrl,
      body,
      metadata,
      title,
      type,
      userId,
    },
  });
  const convex = getConvexClient();
  let pushDelivery: PushDeliverySummary | undefined;

  if (pushEnabled) {
    const pushResult = await sendPushNotificationToUser({
      actionUrl: notification.actionUrl,
      body: notification.body,
      data: {
        type: notification.type,
      },
      notificationId: notification.id,
      title: notification.title,
      userId: notification.userId,
    }).catch((error) => {
      console.error("[student-notification-delivery] push failed", {
        error: error instanceof Error ? error.message : error,
        notificationId: notification.id,
        userId: notification.userId,
      });
      return { failed: 1, sent: 0 };
    });
    pushDelivery = pushResult;

    if (pushResult.sent > 0 || pushResult.failed > 0) {
      await prisma.notification.update({
        where: { id: notification.id },
        data: {
          pushFailedAt: pushResult.failed > 0 ? new Date() : null,
          pushFailureReason:
            pushResult.failed > 0 ? `${pushResult.failed} push token(s) failed.` : null,
          pushSentAt: pushResult.sent > 0 ? new Date() : null,
        },
      });
    }
  }

  if (!convex) {
    return { ...notification, pushDelivery };
  }

  await convex.mutation(api.notifications.create, {
    actionUrl: notification.actionUrl ?? undefined,
    body: notification.body ?? undefined,
    metadata: notification.metadata ?? undefined,
    postgresNotificationId: notification.id,
    title: notification.title,
    type: notification.type,
    userId: notification.userId,
  }).catch((error) => console.error("[notification-live-sync]", error));

  return { ...notification, pushDelivery };
}
