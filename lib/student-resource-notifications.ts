import { createStudentNotification } from "@/lib/student-notification-delivery";

import { NotificationEventType, UpdateType } from "@/app/generated/prisma/client";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";

function eventTypeForResourceEvent(event: "comment" | "like" | "reply") {
  if (event === "like") return NotificationEventType.RESOURCE_LIKE;
  if (event === "reply") return NotificationEventType.COMMENT_REPLY;
  return NotificationEventType.RESOURCE_COMMENT;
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
    imageUrl?: string | null;
    lastName: string | null;
    username: string | null;
  };
  body?: string;
  event: "comment" | "like" | "reply";
  resource: {
    authorId: string | null;
    id: string;
    title: string;
  };
  title: string;
}) {
  if (!resource.authorId || resource.authorId === actor.id) return;

  const actorProfileImageUrls = await getLatestProfileImageUrls([actor.id]);
  const actorProfileImageUrl = getResolvedProfileImageUrl({
    fallbackUrl: actor.imageUrl,
    latestImageUrls: actorProfileImageUrls,
    userId: actor.id,
  });
  const actionUrl = `/student/post/${resource.id}`;
  const profileUrl = `/student/user-profile/${actor.id}`;

  await createStudentNotification({
      actionUrl,
      actorUserId: actor.id,
      body,
      eventType: eventTypeForResourceEvent(event),
      metadata: {
        actionUrl,
        actorId: actor.id,
        event,
        profileImageUrl: actorProfileImageUrl,
        profileUrl,
        resourceId: resource.id,
      },
      profileImageUrl: actorProfileImageUrl,
      profileUrl,
      title,
      type: UpdateType.RESOURCE,
      userId: resource.authorId,
  }).catch((error) => console.error("[resource-notification]", error));
}
