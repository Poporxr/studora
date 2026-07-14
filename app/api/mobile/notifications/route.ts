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

    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        title: true,
        body: true,
        type: true,
        status: true,
        actionUrl: true,
        metadata: true,
        createdAt: true,
      }
    });

    return NextResponse.json({ notifications });
  } catch (error: any) {
    console.error("[mobile-notifications-get]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
