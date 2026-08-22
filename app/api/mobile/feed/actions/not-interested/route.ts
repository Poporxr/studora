import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireMobileActiveUser } from "@/lib/mobile-auth";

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

    await prisma.resourceNotInterested.upsert({
      where: {
        userId_resourceId: {
          userId: user.id,
          resourceId
        }
      },
      update: {},
      create: {
        userId: user.id,
        resourceId
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-not-interested]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
