import { NextResponse } from "next/server";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:student-courses:${user.id}`,
    limit: 30,
    message: "Too many course searches. Try again shortly.",
    windowSeconds: 60,
  });
  if (limited) return limited;

  const universityId = user.studentProfile?.universityId;
  const departmentId = user.studentProfile?.departmentId;
  if (!universityId) return NextResponse.json({ courses: [], levels: [] });

  const { searchParams } = new URL(request.url);
  const searchQuery = searchParams.get("search")?.trim();
  const levelId = searchParams.get("levelId")?.trim();

  const levels = await prisma.academicLevel.findMany({
    orderBy: { rank: "asc" },
    select: { id: true, name: true, rank: true },
  });

  const candidates = await prisma.course.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      universityId,
      ...(levelId ? { levelId } : {}),
      ...(searchQuery
        ? {
            OR: [
              { code: { contains: searchQuery, mode: "insensitive" } },
              { title: { contains: searchQuery, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [
      { level: { rank: "asc" } },
      { semester: "asc" },
      { code: "asc" },
    ],
    select: {
      code: true,
      departmentId: true,
      id: true,
      isVerified: true,
      semester: true,
      title: true,
    },
    take: 150,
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
      code: course.code,
      id: course.id,
      isVerified: course.isVerified,
      semester: course.semester,
      title: course.title,
    }));

  return NextResponse.json(
    { courses, levels },
    {
      headers: {
        "Cache-Control": "private, max-age=300",
      },
    },
  );
}
