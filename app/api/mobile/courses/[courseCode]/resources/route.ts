import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { SavedItemType } from "@/app/generated/prisma/client";

export async function GET(
  request: Request,
  props: { params: Promise<{ courseCode: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-course-resources:${clerkId}`,
      limit: 30,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true } } }
    });

    if (!user || !user.studentProfile?.universityId) {
      return NextResponse.json({ error: "User not found or onboarding incomplete" }, { status: 404 });
    }

    const courseCode = decodeURIComponent(params.courseCode);

    const course = await prisma.course.findFirst({
      where: {
        code: { equals: courseCode, mode: 'insensitive' },
        universityId: user.studentProfile.universityId,
        deletedAt: null,
      },
      select: { id: true }
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const resources = await prisma.resource.findMany({
      where: {
        courseId: course.id,
        status: "APPROVED",
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        createdAt: true,
        viewCount: true,
        bookmarkCount: true,
        thumbnailUrl: true,
        author: {
          select: { id: true, firstName: true, lastName: true, imageUrl: true }
        },
        files: {
          orderBy: { sortOrder: 'asc' },
          select: { id: true, fileName: true, url: true, mimeType: true, sizeBytes: true, pageCount: true }
        },
        savedItems: {
          where: { userId: user.id, itemType: SavedItemType.RESOURCE, deletedAt: null },
          select: { id: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Transform mapping for the frontend
    const formattedResources = resources.map(r => ({
      ...r,
      isClipped: r.savedItems.length > 0,
      savedItems: undefined // delete savedItems array from payload
    }));

    return NextResponse.json({ resources: formattedResources }, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error: any) {
    console.error("[mobile-course-resources]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
