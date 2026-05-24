import { ConvexHttpClient } from "convex/browser";

import type { Prisma, UpdateType } from "@/app/generated/prisma/client";
import { api } from "@/convex/_generated/api";
import prisma from "@/lib/prisma";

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
  body,
  metadata,
  title,
  type,
  userId,
}: {
  actionUrl?: string;
  body?: string;
  metadata?: Prisma.InputJsonValue;
  title: string;
  type: UpdateType;
  userId: string;
}) {
  const safeActionUrl = sanitizeActionUrl(actionUrl);
  const notification = await prisma.notification.create({
    data: {
      actionUrl: safeActionUrl,
      body,
      metadata,
      title,
      type,
      userId,
    },
  });
  const convex = getConvexClient();

  if (!convex) {
    return notification;
  }

  await convex.mutation(api.notifications.create, {
    actionUrl: notification.actionUrl ?? undefined,
    body: notification.body ?? undefined,
    metadata: notification.metadata ?? undefined,
    postgresNotificationId: notification.id,
    title: notification.title,
    type: notification.type,
    userId: notification.userId,
  });

  return notification;
}
