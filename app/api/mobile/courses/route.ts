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

    // Academic levels are global (100L-800L mean the same thing everywhere), so the
    // filter dropdown always shows the full list, not one scoped to the university.
    const levels = await prisma.academicLevel.findMany({
      orderBy: { rank: "asc" },
      select: { id: true, name: true, rank: true }
    });

    // Search the whole university's courses — NOT hard-filtered to the
    // student's own department. A hard department filter would silently hide
    // universal courses (GST111, MTH101 — departmentId is null) and any
    // course from another department (e.g. tagging a resource for a
    // coursemate in a different programme). Instead the student's own
    // department is ranked first, universal courses next, everything else
    // after — search relevance still does the real narrowing.
    const candidates = await prisma.course.findMany({
      where: {
        universityId,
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
        departmentId: true,
        isVerified: true,
      },
      take: 150,
      orderBy: [
        { level: { rank: 'asc' } },
        { semester: 'asc' },
        { code: 'asc' }
      ]
    });

    function departmentTier(courseDepartmentId: string | null) {
      if (departmentId && courseDepartmentId === departmentId) return 0;
      if (!courseDepartmentId) return 1;
      return 2;
    }

    const courses = candidates
      .slice()
      .sort((a, b) => departmentTier(a.departmentId) - departmentTier(b.departmentId))
      .slice(0, 50)
      .map((course) => ({
        id: course.id,
        code: course.code,
        title: course.title,
        semester: course.semester,
        isVerified: course.isVerified,
      }));

    return NextResponse.json({ courses, levels }, {
      headers: {
        "Cache-Control": "private, max-age=300", // 5 minutes cache
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-courses]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
