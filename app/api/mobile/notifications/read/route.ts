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
    const { notificationIds } = body;

    if (!notificationIds || !Array.isArray(notificationIds)) {
      return NextResponse.json({ error: "Invalid notificationIds" }, { status: 400 });
    }

    await prisma.notification.updateMany({
      where: { 
        id: { in: notificationIds },
        userId: user.id 
      },
      data: {
        status: "READ",
        readAt: new Date()
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-notifications-read]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
