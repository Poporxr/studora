import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { userId, errorResponse } = await requireMobileAuth(request);

  if (errorResponse) {
    return errorResponse;
  }

  try {
    const [institutions, faculties, academicLevels] = await Promise.all([
      prisma.institution.findMany({
        where: {
          deletedAt: null,
          isActive: true,
        },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          shortName: true,
          type: true,
          ownership: true,
          state: true,
          city: true,
        },
      }),
      // Faculty/Department are global, shared across every institution.
      prisma.faculty.findMany({
        where: {
          deletedAt: null,
          isActive: true,
          departments: {
            some: { deletedAt: null, isActive: true },
          },
        },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          departments: {
            where: { deletedAt: null, isActive: true },
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.academicLevel.findMany({
        orderBy: { rank: "asc" },
        select: {
          id: true,
          name: true,
          rank: true,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      institutions,
      faculties,
      academicLevels,
    });
  } catch (error) {
    console.error("Failed to load mobile onboarding catalog", error);
    return NextResponse.json(
      { error: "Could not load the academic catalog." },
      { status: 500 },
    );
  }
}
