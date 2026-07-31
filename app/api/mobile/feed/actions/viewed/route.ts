import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { recordStudentHomeFeedImpressions } from "@/lib/student-home-feed";

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true, departmentId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const resourceIds = body.resourceIds;

    if (!Array.isArray(resourceIds)) {
      return NextResponse.json({ error: "resourceIds array is required" }, { status: 400 });
    }

    await recordStudentHomeFeedImpressions({ resourceIds, user: user as any, source: "mobile" });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[mobile-feed-viewed]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
