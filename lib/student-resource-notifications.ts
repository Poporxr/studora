import { ConvexHttpClient } from "convex/browser";

import { UpdateType } from "@/app/generated/prisma/client";
import { api } from "@/convex/_generated/api";
import prisma from "@/lib/prisma";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

export function formatActorName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.username || user.email;
}

export async function notifyResourceUploader({
  actor,
  body,
  event,
  resource,
  title,
}: {
  actor: {
    email: string;
    firstName: string | null;
    id: string;
    lastName: string | null;
    username: string | null;
  };
  body?: string;
  event: "comment" | "like";
  resource: {
    authorId: string | null;
    id: string;
    title: string;
  };
  title: string;
}) {
  if (!resource.authorId || resource.authorId === actor.id) return;

  const notification = await prisma.notification.create({
    data: {
      actionUrl: `/student/post/${resource.id}`,
      body,
      metadata: {
        actorId: actor.id,
        event,
        resourceId: resource.id,
      },
      title,
      type: UpdateType.RESOURCE,
      userId: resource.authorId,
    },
  });
  const convex = getConvexClient();

  if (!convex) return;

  await convex.mutation(api.notifications.create, {
    actionUrl: notification.actionUrl ?? undefined,
    body: notification.body ?? undefined,
    metadata: notification.metadata ?? undefined,
    postgresNotificationId: notification.id,
    title: notification.title,
    type: notification.type,
    userId: notification.userId,
  });
}
