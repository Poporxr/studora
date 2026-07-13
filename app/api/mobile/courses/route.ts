import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-courses:${clerkId}`,
      limit: 30,
      message: "Too many search requests. Try again shortly.",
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
      return NextResponse.json({ courses: [] });
    }

    const { searchParams } = new URL(request.url);
    const searchQuery = searchParams.get("search");

    // Fetch active courses for the user's university
    const courses = await prisma.course.findMany({
      where: {
        universityId,
        isActive: true,
        deletedAt: null,
        ...(searchQuery ? {
          OR: [
            { code: { contains: searchQuery, mode: 'insensitive' } },
            { title: { contains: searchQuery, mode: 'insensitive' } }
          ]
        } : {})
      },
      select: {
        id: true,
        code: true,
        title: true,
      },
      take: 50, // Limit to 50 to keep payload small, rely on search for specific courses
      orderBy: {
        code: 'asc'
      }
    });

    return NextResponse.json({ courses }, {
      headers: {
        "Cache-Control": "private, max-age=300", // 5 minutes cache
      },
    });
  } catch (error: any) {
    console.error("[mobile-courses]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
