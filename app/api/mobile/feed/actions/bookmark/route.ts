import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const resourceId = body.resourceId;

    if (!resourceId) {
      return NextResponse.json({ error: "Resource ID is required" }, { status: 400 });
    }

    const existingBookmark = await prisma.postBookmark.findFirst({
      where: {
        userId: user.id,
        resourceId,
      }
    });

    if (existingBookmark) {
      await prisma.postBookmark.delete({ where: { id: existingBookmark.id } });
      await prisma.resource.update({
        where: { id: resourceId },
        data: { bookmarkCount: { decrement: 1 } }
      });
      return NextResponse.json({ bookmarked: false });
    } else {
      await prisma.postBookmark.create({
        data: {
          userId: user.id,
          resourceId,
        }
      });
      await prisma.resource.update({
        where: { id: resourceId },
        data: { bookmarkCount: { increment: 1 } }
      });
      return NextResponse.json({ bookmarked: true });
    }
  } catch (error: unknown) {
    console.error("[mobile-bookmark]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
