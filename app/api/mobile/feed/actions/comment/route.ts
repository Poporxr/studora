import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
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
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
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
      select: { id: true, universityId: true }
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

    return NextResponse.json({ success: true, commentId });
  } catch (error: any) {
    console.error("[mobile-comment]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
