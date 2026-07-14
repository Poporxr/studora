import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const clipped = await prisma.savedItem.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        itemType: true,
        createdAt: true,
        resource: {
          select: { id: true, title: true, type: true }
        },
        blogPost: {
          select: { id: true, title: true, excerpt: true }
        },
        update: {
          select: { id: true, title: true, body: true }
        }
      }
    });

    return NextResponse.json({ clipped });
  } catch (error: any) {
    console.error("[mobile-me-clipped]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
