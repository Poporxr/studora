import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";

export async function GET(
  request: Request,
  props: { params: Promise<{ courseCode: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-course-details:${clerkId}`,
      limit: 30,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const courseCode = decodeURIComponent(params.courseCode);

    // Course viewing is global, not scoped to the viewer's own university —
    // search already surfaces courses from any university (see
    // lib/mobile-search.ts's getCoursePool), so a university-scoped lookup
    // here 404s on exactly the courses search just showed as real results.
    // Course.code is only unique per-university, not globally, so a shared
    // code across two schools resolves to whichever row is oldest — a known,
    // accepted tradeoff of courses staying per-university records.
    const course = await prisma.course.findFirst({
      where: {
        code: { equals: courseCode, mode: 'insensitive' },
        deletedAt: null,
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        code: true,
        title: true,
        description: true,
        department: { select: { name: true } },
      }
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    // 1. Fetch Top Resources (Ordered by bookmarks and views)
    const topResources = await prisma.resource.findMany({
      where: {
        courseId: course.id,
        status: "APPROVED",
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        type: true,
        bookmarkCount: true,
        viewCount: true,
        downloadCount: true,
        author: {
          select: { id: true, firstName: true, lastName: true, imageUrl: true }
        },
        files: {
          orderBy: { sortOrder: 'asc' },
          take: 1,
          select: { url: true, mimeType: true }
        }
      },
      orderBy: [
        { bookmarkCount: 'desc' },
        { viewCount: 'desc' }
      ],
      take: 5
    });

    const topResourceAuthorIds = topResources.map((resource) => resource.author?.id).filter((id): id is string => Boolean(id));
    const topResourceImageUrls = await getLatestProfileImageUrls(topResourceAuthorIds);
    const formattedTopResources = topResources.map((resource) => ({
      ...resource,
      author: resource.author
        ? {
            ...resource.author,
            imageUrl: getResolvedProfileImageUrl({
              fallbackUrl: resource.author.imageUrl,
              latestImageUrls: topResourceImageUrls,
              userId: resource.author.id,
            }),
          }
        : null,
    }));

    // 2. Fetch Top Contributors using Prisma GroupBy
    // Count how many APPROVED resources each author has in this course
    const contributions = await prisma.resource.groupBy({
      by: ['authorId'],
      where: {
        courseId: course.id,
        status: "APPROVED",
        deletedAt: null,
        authorId: { not: null }
      },
      _count: {
        _all: true
      },
      orderBy: {
        _count: { authorId: 'desc' }
      },
      take: 10
    });

    const contributorIds = contributions.map(c => c.authorId).filter(Boolean) as string[];
    
    let topContributors: Array<{
      avatar: string | null | undefined;
      contributions: number;
      id: string | undefined;
      name: string;
      points: number;
      subscriptionBadge: boolean;
    }> = [];
    if (contributorIds.length > 0) {
      const users = await prisma.user.findMany({
        where: { id: { in: contributorIds } },
        select: { id: true, firstName: true, lastName: true, imageUrl: true, metadata: true }
      });
      const [contributorImageUrls, contributorSubscriptionBadgeIds] = await Promise.all([
        getLatestProfileImageUrls(contributorIds),
        getProSubscriptionBadgeUserIds(contributorIds),
      ]);
      
      // Map counts to users
      topContributors = contributions.map(c => {
        const u = users.find(user => user.id === c.authorId);
        const metadata =
          u?.metadata && typeof u.metadata === "object" && !Array.isArray(u.metadata)
            ? u.metadata as Record<string, unknown>
            : {};
        const points = typeof metadata.points === "number" ? metadata.points : 0;

        return {
          id: u?.id,
          name: `${u?.firstName || ''} ${u?.lastName || ''}`.trim(),
          avatar: u
            ? getResolvedProfileImageUrl({
                fallbackUrl: u.imageUrl,
                latestImageUrls: contributorImageUrls,
                userId: u.id,
              })
            : null,
          contributions: c._count._all,
          points,
          subscriptionBadge: u ? contributorSubscriptionBadgeIds.has(u.id) : false,
        };
      }).filter(c => c.id);
    }

    return NextResponse.json({ course, topResources: formattedTopResources, topContributors }, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-course-details]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
