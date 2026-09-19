import { createStudentNotification } from "@/lib/student-notification-delivery";
import { NotificationEventType, UpdateType } from "@/app/generated/prisma/client";
import { ConvexHttpClient } from "convex/browser";
import type { Id } from "@/convex/_generated/dataModel";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

import { api } from "@/convex/_generated/api";
import { getResourceComments } from "@/app/(student)/student/_components/student-post-data";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";
import { getAccessibleStudentResource } from "@/lib/student-resource-access";
import {
  formatActorName,
  notifyResourceUploader,
} from "@/lib/student-resource-notifications";

export const runtime = "nodejs";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.username || user.email;
}

function getUserHandle(user: { email: string; username: string | null }) {
  if (user.username) return `@${user.username}`;

  const emailHandle = user.email.split("@")[0];
  return emailHandle ? `@${emailHandle}` : "@studora";
}

function getInitials(value: string) {
  return value
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

async function revalidateCommentSurfaces() {
  revalidateTag("student-resources", "max");
  revalidateTag("student-courses", "max");
  await invalidateCacheScopes([
    "student-home",
    "student-post",
    "student-resource",
    "student-search",
  ]);
}

export async function GET(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:comments-read:${user.id}`,
    limit: 240,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many comment requests. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const requestUrl = new URL(request.url);
  const resourceId = requestUrl.searchParams.get("resourceId")?.trim();

  if (!resourceId) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const comments = await getResourceComments(resource.id, user.id);

  return NextResponse.json(
    { comments },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:comments:${user.id}`,
    limit: 12,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many comments. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const payload = (await request.json().catch(() => null)) as {
    body?: unknown;
    parentCommentId?: unknown;
    resourceId?: unknown;
  } | null;
  const resourceId =
    typeof payload?.resourceId === "string" ? payload.resourceId.trim() : "";
  const body = typeof payload?.body === "string" ? payload.body.trim() : "";
  const parentCommentId =
    typeof payload?.parentCommentId === "string"
      ? payload.parentCommentId.trim()
      : "";

  if (!resourceId) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }

  if (body.length < 2) {
    return NextResponse.json(
      { error: "Comment must be at least 2 characters." },
      { status: 400 },
    );
  }

  if (body.length > 2000) {
    return NextResponse.json(
      { error: "Comment must be 2,000 characters or fewer." },
      { status: 400 },
    );
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const convex = getConvexClient();

  if (!convex) {
    return NextResponse.json(
      { error: "Comment service is not configured." },
      { status: 503 },
    );
  }

  if (parentCommentId) {
    const parentComment = await convex.query(api.comments.getById, {
      commentId: parentCommentId as Id<"comments">,
    });

    if (
      !parentComment ||
      parentComment.resourceId !== resource.id ||
      parentComment.status !== "visible"
    ) {
      return NextResponse.json(
        { error: "The comment you are replying to is no longer available." },
        { status: 404 },
      );
    }
  }

  const author = formatUserName(user);
  const profileImageUrls = await getLatestProfileImageUrls([user.id]);
  const authorImageUrl = getResolvedProfileImageUrl({
    fallbackUrl: user.imageUrl,
    latestImageUrls: profileImageUrls,
    userId: user.id,
  });
  const commentId = await convex.mutation(api.comments.create, {
    resourceId: resource.id,
    universityId: user.studentProfile?.universityId ?? resource.universityId,
    authorUserId: user.id,
    clerkUserId: user.clerkId,
    ...(parentCommentId
      ? { parentCommentId: parentCommentId as Id<"comments"> }
      : {}),
    body,
    metadata: {
      author,
      authorHandle: getUserHandle(user),
      authorImageUrl,
      avatarInitials: getInitials(author),
    },
  });

  await prisma.resource.update({
    where: { id: resource.id },
    data: {
      commentCount: { increment: 1 },
    },
  });

  const actorName = formatActorName(user);
  const parent = parentCommentId ? await convex.query(api.comments.getById, { commentId: parentCommentId as Id<"comments"> }) : null;
  if (parent && parent.authorUserId !== user.id) {
    await createStudentNotification({ userId: parent.authorUserId, actorUserId: user.id, type: UpdateType.RESOURCE, eventType: NotificationEventType.COMMENT_REPLY, title: actorName + " replied to your comment", body, actionUrl: "/student/post/" + resource.id + "?commentId=" + parentCommentId, profileUrl: "/student/user-profile/" + user.id, profileImageUrl: authorImageUrl, metadata: { event: "reply", resourceId: resource.id, commentId } }).catch((error) => console.error("[reply-notification]", error));
  }
  if (!parent || parent.authorUserId !== resource.authorId) {
    await notifyResourceUploader({ actor: user, body, event: parent ? "reply" : "comment", resource, title: actorName + (parent ? " replied on your post" : " commented on your post") });
  }

  await revalidateCommentSurfaces();

  return NextResponse.json({
    comment: {
      id: commentId,
      authorUserId: user.id,
      author,
      handle: getUserHandle(user),
      avatarImageUrl: authorImageUrl,
      avatarInitials: getInitials(author),
      profileHref: `/student/user-profile/${user.id}`,
      body,
      likes: "0",
      parentCommentId: parentCommentId || undefined,
      time: "Just now",
      replies: [],
    },
    commentId,
    ok: true,
  });
}

export async function DELETE(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:comments-delete:${user.id}`,
    limit: 30,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many delete requests. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const payload = (await request.json().catch(() => null)) as {
    commentId?: unknown;
    resourceId?: unknown;
  } | null;
  const commentId =
    typeof payload?.commentId === "string" ? payload.commentId.trim() : "";
  const resourceId =
    typeof payload?.resourceId === "string" ? payload.resourceId.trim() : "";

  if (!commentId || !resourceId) {
    return NextResponse.json(
      { error: "Comment id and resource id are required." },
      { status: 400 },
    );
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const convex = getConvexClient();

  if (!convex) {
    return NextResponse.json(
      { error: "Comment service is not configured." },
      { status: 503 },
    );
  }

  const comment = await convex.query(api.comments.getById, {
    commentId: commentId as Id<"comments">,
  });

  if (
    !comment ||
    comment.resourceId !== resource.id ||
    comment.status !== "visible"
  ) {
    return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  }

  if (comment.authorUserId !== user.id) {
    return NextResponse.json(
      { error: "You can only delete your own comments." },
      { status: 403 },
    );
  }

  await convex.mutation(api.comments.updateStatus, {
    commentId: commentId as Id<"comments">,
    status: "deleted",
  });

  await prisma.resource.updateMany({
    where: { id: resource.id, commentCount: { gt: 0 } },
    data: {
      commentCount: { decrement: 1 },
    },
  });

  await revalidateCommentSurfaces();

  return NextResponse.json({ ok: true });
}
