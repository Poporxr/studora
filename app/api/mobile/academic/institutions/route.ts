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

  const institutions = await prisma.institution.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { shortName: { contains: query, mode: "insensitive" } },
              { state: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    select: {
      city: true,
      id: true,
      name: true,
      shortName: true,
      state: true,
      type: true,
    },
    take: 80,
  });

  return NextResponse.json({ institutions });
}
