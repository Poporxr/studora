import { createStudentNotification } from "@/lib/student-notification-delivery";
import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { formatActorName } from "@/lib/student-resource-notifications";
import { NotificationEventType, UpdateType } from "@/app/generated/prisma/client";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { 
        id: true, 
        clerkId: true,
        firstName: true, 
        lastName: true, 
        username: true, 
        email: true,
        imageUrl: true,
        studentProfile: { select: { universityId: true } } 
      }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const payload = await request.json();
    const commentId = payload.commentId as Id<"comments">;
    const resourceId = payload.resourceId;

    if (!commentId || !resourceId) return NextResponse.json({ error: "commentId and resourceId are required." }, { status: 400 });

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: { id: true }
    });

    if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });

    const convex = getConvexClient();
    if (!convex) return NextResponse.json({ error: "Like service is not configured." }, { status: 503 });

    const result = await convex.mutation(api.commentReactions.toggleLike, {
      commentId,
      resourceId,
      userId: user.id,
      clerkUserId: clerkId!,
    });

    // Notify comment author if it was liked (assuming author UserId is available via Convex)
    // To do this properly, we'd fetch the comment from Convex
    const comment = await convex.query(api.comments.getById, { commentId });
    if (result.liked && comment && comment.authorUserId !== user.id) {
        const actorName = formatActorName(user);
        const profileImageUrls = await getLatestProfileImageUrls([user.id]);
        const profileImageUrl = getResolvedProfileImageUrl({
          fallbackUrl: user.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: user.id,
        });
        const actionUrl = `/student/post/${resourceId}?commentId=${commentId}`;
        const profileUrl = `/student/user-profile/${user.id}`;

        // Trigger an in-app notification to the comment author
        await createStudentNotification({
              userId: comment.authorUserId,
              title: `${actorName} liked your comment`,
              body: `Someone liked your comment on a post.`,
              type: UpdateType.RESOURCE,
              eventType: NotificationEventType.COMMENT_LIKE,
              actionUrl,
              actorUserId: user.id,
              profileImageUrl,
              profileUrl,
              metadata: { actionUrl, actorId: user.id, event: "comment_like", profileImageUrl, profileUrl, resourceId, commentId }
        }).catch((error) => console.error("[comment-like-notification]", error));
    }

    return NextResponse.json({ success: true, count: result.count, liked: result.liked });
  } catch (error: unknown) {
    console.error("[mobile-comment-like]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
