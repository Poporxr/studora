import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

function normalize(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: {
        studentProfile: {
          select: {
            university: { select: { name: true, shortName: true } },
            universityId: true,
            department: { select: { id: true, name: true } },
            departmentId: true,
            level: { select: { id: true, name: true } },
            levelId: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      institutionId: user.studentProfile?.universityId ?? null,
      institution: user.studentProfile?.university?.name ?? null,
      institutionShortName: user.studentProfile?.university?.shortName ?? null,
      departmentId: user.studentProfile?.departmentId ?? null,
      department: user.studentProfile?.department?.name ?? null,
      levelId: user.studentProfile?.levelId ?? null,
      level: user.studentProfile?.level?.name ?? null,
    });
  } catch (error) {
    console.error("[mobile-me-academic-get]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const payload = (await request.json().catch(() => null)) as {
      departmentId?: unknown;
      institutionId?: unknown;
      levelId?: unknown;
    } | null;
    const institutionId = normalize(payload?.institutionId);
    const departmentId = normalize(payload?.departmentId);
    const levelId = normalize(payload?.levelId);

    if (!institutionId && !departmentId && !levelId) {
      return NextResponse.json({ error: "No academic field was provided." }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: {
        id: true,
        studentProfile: {
          select: {
            id: true,
            universityId: true,
          },
        },
      },
    });

    if (!user?.studentProfile) {
      return NextResponse.json({ error: "Student profile not found." }, { status: 404 });
    }

    const nextUniversityId = institutionId || user.studentProfile.universityId;
    const [institution, department, level, currentTerm] = await Promise.all([
      institutionId
        ? prisma.institution.findFirst({
            where: { deletedAt: null, id: institutionId, isActive: true },
            select: { id: true },
          })
        : Promise.resolve({ id: nextUniversityId }),
      departmentId
        ? prisma.department.findFirst({
            where: { deletedAt: null, id: departmentId, isActive: true },
            select: { facultyId: true, id: true },
          })
        : Promise.resolve(null),
      levelId
        ? prisma.academicLevel.findFirst({
            where: { id: levelId },
            select: { id: true },
          })
        : Promise.resolve(null),
      institutionId
        ? prisma.academicTerm.findFirst({
            where: { isCurrent: true, universityId: institutionId },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);

    if (institutionId && !institution) {
      return NextResponse.json({ error: "Please choose a valid university." }, { status: 400 });
    }

    if (departmentId && !department) {
      return NextResponse.json({ error: "Please choose a valid department." }, { status: 400 });
    }

    if (levelId && !level) {
      return NextResponse.json({ error: "Please choose a valid level." }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      if (departmentId) {
        await tx.universityDepartment.upsert({
          where: {
            universityId_departmentId: {
              departmentId,
              universityId: nextUniversityId,
            },
          },
          create: {
            departmentId,
            universityId: nextUniversityId,
          },
          update: {},
        });
      }

      await tx.studentProfile.update({
        where: { id: user.studentProfile!.id },
        data: {
          ...(institutionId
            ? {
                currentTermId: currentTerm?.id ?? null,
                universityId: institutionId,
                ...(institutionId !== user.studentProfile!.universityId
                  ? { departmentId: null, facultyId: null, semester: null }
                  : {}),
              }
            : {}),
          ...(departmentId
            ? {
                departmentId,
                facultyId: department!.facultyId,
              }
            : {}),
          ...(levelId ? { levelId } : {}),
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[mobile-me-academic-patch]", error);
    return NextResponse.json({ error: "Could not update academic profile." }, { status: 500 });
  }
}
