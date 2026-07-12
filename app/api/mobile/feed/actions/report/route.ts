import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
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

    const body = await request.json();
    const resourceId = body.resourceId;
    const reason = body.reason || "OTHER";
    const details = body.details;

    if (!resourceId) {
      return NextResponse.json({ error: "Resource ID is required" }, { status: 400 });
    }

    await prisma.resourceReport.create({
      data: {
        resourceId,
        reporterId: user.id,
        reason,
        details,
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[mobile-report]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
