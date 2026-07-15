import prisma from "@/lib/prisma";
import { InstitutionType } from "@/app/generated/prisma/client";
import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { userId, errorResponse } = await requireMobileAuth(request);

  if (errorResponse) {
    return errorResponse;
  }

  try {
    const institutions = await prisma.institution.findMany({
      where: {
        deletedAt: null,
        isActive: true,
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        shortName: true,
        type: true,
        ownership: true,
        state: true,
        city: true,
        faculties: {
          where: {
            deletedAt: null,
            isActive: true,
            departments: {
              some: {
                deletedAt: null,
                isActive: true,
              },
            },
          },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            departments: {
              where: {
                deletedAt: null,
                isActive: true,
              },
              orderBy: { name: "asc" },
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        academicLevels: {
          orderBy: { rank: "asc" },
          select: {
            id: true,
            name: true,
            rank: true,
          },
        },
        academicTerms: {
          orderBy: [{ isCurrent: "desc" }, { session: "desc" }, { semester: "asc" }],
          select: {
            id: true,
            name: true,
            session: true,
            semester: true,
            isCurrent: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      institutionTypes: [
        { label: "Universities", value: InstitutionType.UNIVERSITY },
        { label: "Polytechnics", value: InstitutionType.POLYTECHNIC },
        { label: "Colleges of Education", value: InstitutionType.COLLEGE_OF_EDUCATION },
      ],
      institutions,
    });
  } catch (error) {
    console.error("Failed to load mobile onboarding catalog", error);
    return NextResponse.json(
      { error: "Could not load the academic catalog." },
      { status: 500 },
    );
  }
}
