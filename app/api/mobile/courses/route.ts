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
      select: { id: true, studentProfile: { select: { universityId: true, departmentId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const universityId = user.studentProfile?.universityId;
    const departmentId = user.studentProfile?.departmentId;
    if (!universityId) {
      return NextResponse.json({ courses: [] });
    }

    const { searchParams } = new URL(request.url);
    const searchQuery = searchParams.get("search");
    const levelId = searchParams.get("levelId");

    // Fetch available levels for the university so the frontend can build a filter
    const levels = await prisma.academicLevel.findMany({
      where: { universityId },
      orderBy: { rank: "asc" },
      select: { id: true, name: true, rank: true }
    });

    // Fetch active courses for the user's university and department
    const courses = await prisma.course.findMany({
      where: {
        universityId,
        departmentId: departmentId ?? undefined,
        ...(levelId ? { levelId } : {}),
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
        semester: true,
      },
      take: 50, // Limit to 50 to keep payload small, rely on search for specific courses
      orderBy: [
        { level: { rank: 'asc' } },
        { semester: 'asc' },
        { code: 'asc' }
      ]
    });

    return NextResponse.json({ courses, levels }, {
      headers: {
        "Cache-Control": "private, max-age=300", // 5 minutes cache
      },
    });
  } catch (error: any) {
    console.error("[mobile-courses]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
