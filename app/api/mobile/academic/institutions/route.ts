import { NextResponse } from "next/server";

import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { userId, errorResponse } = await requireMobileAuth(request);
  if (errorResponse) return errorResponse;

  const limited = await rateLimit({
    key: `studora:ratelimit:mobile-academic-institutions:${userId}`,
    limit: 60,
    windowSeconds: 60,
  });

  if (!limited.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("query") ?? "").trim();
  const cursor = (searchParams.get("cursor") ?? "").trim();
  const limit = 30;

  const cursorInstitution = cursor
    ? await prisma.institution.findUnique({
        where: { id: cursor },
        select: { id: true, name: true },
      })
    : null;
  const andFilters = [
    query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" as const } },
            { shortName: { contains: query, mode: "insensitive" as const } },
            { state: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : null,
    cursorInstitution
      ? {
          OR: [
            { name: { gt: cursorInstitution.name } },
            { name: cursorInstitution.name, id: { gt: cursorInstitution.id } },
          ],
        }
      : null,
  ].filter((filter) => filter !== null);

  const institutions = await prisma.institution.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      ...(andFilters.length > 0 ? { AND: andFilters } : {}),
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      city: true,
      id: true,
      name: true,
      shortName: true,
      state: true,
      type: true,
    },
    take: limit + 1,
  });

  const page = institutions.slice(0, limit);
  const nextCursor = institutions.length > limit ? page.at(-1)?.id ?? null : null;

  return NextResponse.json({ institutions: page, nextCursor });
}
