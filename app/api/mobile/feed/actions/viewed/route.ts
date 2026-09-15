import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { recordStudentHomeFeedImpressions } from "@/lib/student-home-feed";
import { checkApiRateLimit } from "@/lib/api-rate-limit";

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;
    const limited = await checkApiRateLimit({ key: `mobile-feed-impressions:${clerkId}`, limit: 120, windowSeconds: 60, message: "Too many impression requests." });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true, departmentId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const resourceIds = body.resourceIds;

    if (!Array.isArray(resourceIds) || resourceIds.length > 20 || resourceIds.some((id) => typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))) {
      return NextResponse.json({ error: "resourceIds array is required" }, { status: 400 });
    }

    const result = await recordStudentHomeFeedImpressions({
      resourceIds,
      source: "mobile",
      user: user as Parameters<typeof recordStudentHomeFeedImpressions>[0]["user"],
    });

    if (result.accepted > 0 && !result.stored) return NextResponse.json({ error: "Impression storage unavailable." }, { status: 503 });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-feed-viewed]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
