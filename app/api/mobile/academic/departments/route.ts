import { NextResponse } from "next/server";

import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { userId, errorResponse } = await requireMobileAuth(request);
  if (errorResponse) return errorResponse;

  const limited = await rateLimit({
    key: `studora:ratelimit:mobile-academic-departments:${userId}`,
    limit: 60,
    windowSeconds: 60,
  });

  if (!limited.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const institutionId = (searchParams.get("institutionId") ?? "").trim();
  const query = (searchParams.get("query") ?? "").trim();
  const cursor = (searchParams.get("cursor") ?? "").trim();
  const limit = 35;

  const cursorDepartment = cursor
    ? await prisma.department.findUnique({
        where: { id: cursor },
        select: { id: true, name: true },
      })
    : null;
  const andFilters = [
    query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" as const } },
            { code: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : null,
    cursorDepartment
      ? {
          OR: [
            { name: { gt: cursorDepartment.name } },
            { name: cursorDepartment.name, id: { gt: cursorDepartment.id } },
          ],
        }
      : null,
  ].filter((filter) => filter !== null);

  const offeredDepartmentIds = institutionId
    ? (
        await prisma.universityDepartment.findMany({
          where: { universityId: institutionId },
          select: { departmentId: true },
        })
      ).map((row) => row.departmentId)
    : [];

  const departments = await prisma.department.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      ...(offeredDepartmentIds.length > 0 ? { id: { in: offeredDepartmentIds } } : {}),
      ...(andFilters.length > 0 ? { AND: andFilters } : {}),
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      code: true,
      faculty: { select: { name: true } },
      facultyId: true,
      id: true,
      name: true,
    },
    take: limit + 1,
  });

  const page = departments.slice(0, limit);
  const nextCursor = departments.length > limit ? page.at(-1)?.id ?? null : null;

  return NextResponse.json({ departments: page, nextCursor });
}
