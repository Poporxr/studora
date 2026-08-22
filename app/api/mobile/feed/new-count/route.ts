import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-new-count:${clerkId}`,
      limit: 15,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const since = searchParams.get("since");
    
    if (!since) {
      return NextResponse.json({ newPostsCount: 0 });
    }

    const sinceDate = new Date(since);
    if (isNaN(sinceDate.getTime())) {
      return NextResponse.json({ error: "Invalid since date" }, { status: 400 });
    }

    // A lightweight count query to find new resources at the user's university
    const newPostsCount = await prisma.resource.count({
      where: {
        universityId: user.studentProfile?.universityId,
        createdAt: {
          gt: sinceDate,
        },
        status: "APPROVED", // Assuming only approved posts show up in the feed
      },
    });

    return NextResponse.json({ newPostsCount }, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-feed-new-count]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
