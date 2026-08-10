import { NextResponse } from "next/server";

import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { errorResponse } = await requireMobileAuth(request);
  if (errorResponse) return errorResponse;

  const levels = await prisma.academicLevel.findMany({
    orderBy: { rank: "asc" },
    select: {
      id: true,
      name: true,
      rank: true,
    },
  });

  return NextResponse.json({ levels });
}
