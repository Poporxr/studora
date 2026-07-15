import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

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
      select: { id: true, studentProfile: { select: { universityId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const payload = await request.json();
    const resourceId = payload.resourceId;

    if (!resourceId) return NextResponse.json({ error: "Resource id is required." }, { status: 400 });

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: { id: true, universityId: true }
    });

    if (!resource) return NextResponse.json({ error: "Resource not found." }, { status: 404 });

    const convex = getConvexClient();
    if (!convex) return NextResponse.json({ error: "Like service is not configured." }, { status: 503 });

    const result = await convex.mutation(api.resourceReactions.toggleLike, {
      resourceId: resource.id,
      universityId: user.studentProfile?.universityId ?? resource.universityId,
      userId: user.id,
      clerkUserId: clerkId!,
    });

    await prisma.resource.update({
      data: { reactionCount: result.count },
      where: { id: resource.id },
    });

    return NextResponse.json({ success: true, count: result.count, liked: result.liked });
  } catch (error: any) {
    console.error("[mobile-like]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
