import { createStudentNotification } from "@/lib/student-notification-delivery";
import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { NotificationEventType, UpdateType } from "@/app/generated/prisma/client";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { formatActorName, notifyResourceUploader } from "@/lib/student-resource-notifications";
import type { Id } from "@/convex/_generated/dataModel";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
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

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, email: true, firstName: true, lastName: true, username: true, imageUrl: true, studentProfile: { select: { universityId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const payload = await request.json();
    const resourceId = payload.resourceId;
    const body = payload.body;
    const parentCommentId = payload.parentCommentId;

    if (!resourceId) return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
    if (!body || body.length < 2) return NextResponse.json({ error: "Comment must be at least 2 characters." }, { status: 400 });
    if (body.length > 2000) return NextResponse.json({ error: "Comment must be 2,000 characters or fewer." }, { status: 400 });

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: { authorId: true, id: true, title: true, universityId: true }
    });

    if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });

    const convex = getConvexClient();
    if (!convex) return NextResponse.json({ error: "Comment service is not configured." }, { status: 503 });

    const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.username || user.email;
    const handle = user.username ? `@${user.username}` : `@${user.email.split("@")[0]}`;
    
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
      clerkUserId: clerkId,
      ...(parentCommentId ? { parentCommentId: parentCommentId as Id<"comments"> } : {}),
      body,
      metadata: {
        author: name,
        authorHandle: handle,
        authorImageUrl,
        avatarInitials: getInitials(name),
      },
    });

    await prisma.resource.update({
      where: { id: resource.id },
      data: { commentCount: { increment: 1 } },
    });

    const actorName = formatActorName(user);
    const actionUrl = `/student/post/${resource.id}${parentCommentId ? `?commentId=${parentCommentId}` : ""}`;
    const profileUrl = `/student/user-profile/${user.id}`;
    const notificationMetadata = {
      actionUrl,
      actorId: user.id,
      commentId,
      event: parentCommentId ? "reply" : "comment",
      profileImageUrl: authorImageUrl,
      profileUrl,
      resourceId: resource.id,
    };

    if (parentCommentId) {
      const parentComment = await convex.query(api.comments.getById, { commentId: parentCommentId as Id<"comments"> });
      if (parentComment && parentComment.authorUserId !== user.id) {
        await createStudentNotification({
            actionUrl,
            actorUserId: user.id,
            body,
            eventType: NotificationEventType.COMMENT_REPLY,
            metadata: { ...notificationMetadata, parentCommentId },
            profileImageUrl: authorImageUrl,
            profileUrl,
            title: `${actorName} replied to your comment`,
            type: UpdateType.RESOURCE,
            userId: parentComment.authorUserId,
        }).catch((error) => console.error("[reply-notification]", error));
      }

      if (resource.authorId !== parentComment?.authorUserId) {
        await notifyResourceUploader({
          actor: user,
          body,
          event: "reply",
          resource,
          title: `${actorName} replied on your resource`,
        });
      }
    } else {
      await notifyResourceUploader({
        actor: user,
        body,
        event: "comment",
        resource,
        title: `${actorName} commented on your resource`,
      });
    }

    return NextResponse.json({ success: true, commentId });
  } catch (error: unknown) {
    console.error("[mobile-comment]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
