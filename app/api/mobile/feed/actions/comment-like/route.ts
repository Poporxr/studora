import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { notifyResourceUploader } from "@/lib/student-resource-notifications";
import { formatActorName } from "@/lib/student-resource-notifications";
import { getAccessibleStudentResource } from "@/lib/student-resource-access";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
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
        const fullUser = await prisma.user.findUnique({
            where: { id: user.id },
            include: { studentProfile: true }
        });

        // Trigger an in-app notification to the comment author
        await prisma.notification.create({
            data: {
              userId: comment.authorUserId,
              title: `${formatActorName(fullUser as any)} liked your comment`,
              body: `Someone liked your comment on a post.`,
              type: "GENERAL",
              actionUrl: `/post/${resourceId}?commentId=${commentId}`,
              metadata: { resourceId, commentId }
            }
        });
    }

    return NextResponse.json({ success: true, count: result.count, liked: result.liked });
  } catch (error: any) {
    console.error("[mobile-comment-like]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
