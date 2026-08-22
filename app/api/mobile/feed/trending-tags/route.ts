import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-trending-tags:${clerkId}`,
      limit: 10,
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

    const universityId = user.studentProfile?.universityId;
    if (!universityId) {
      return NextResponse.json({ tags: [] });
    }

    // Get the most popular tags from recent resources at this university
    // A robust way to do this in Prisma is fetching recent resources and extracting tags
    // For extreme performance, you'd cache this in Redis.
    const recentResources = await prisma.resource.findMany({
      where: {
        universityId,
        status: "APPROVED",
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      },
      select: {
        tags: true,
      },
      take: 500
    });

    const tagCounts: Record<string, number> = {};
    for (const resource of recentResources) {
      for (const tag of resource.tags) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    }

    const sortedTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count }));

    return NextResponse.json({ tags: sortedTags }, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600", // Cache heavily
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-feed-trending-tags]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
