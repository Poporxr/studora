import type { Prisma } from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

import { AcademicProfileForm } from "../../_components/student-settings-edit-forms";

export const revalidate = 0;

function getJsonObject(value: Prisma.JsonValue | null | undefined) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {} as Record<string, unknown>;
  }

  return value as Record<string, unknown>;
}

function getNextMatricChangeDate(value: Prisma.JsonValue | null | undefined) {
  const lastChangedValue = getJsonObject(value).matricNumberLastChangedAt;

  if (typeof lastChangedValue !== "string") {
    return null;
  }

  const lastChangedAt = new Date(lastChangedValue);

  if (Number.isNaN(lastChangedAt.getTime())) {
    return null;
  }

  const nextDate = new Date(lastChangedAt);
  nextDate.setMonth(nextDate.getMonth() + 1);

  return nextDate > new Date() ? nextDate.toISOString() : null;
}

async function getAcademicOptions() {
  // Faculties, their departments, and academic levels are global/shared
  // across institutions (Nigerian curricula are standardized nationally),
  // so they're fetched once and attached to every institution below.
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
      },
    }),
    prisma.faculty.findMany({
      where: {
        deletedAt: null,
        isActive: true,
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
    }),
    prisma.academicLevel.findMany({
      orderBy: [{ rank: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
      },
    }),
  ]);

  return institutions.map((institution) => ({
    ...institution,
    academicLevels,
    faculties,
  }));
}

export default async function StudentSettingsAcademicPage() {
  const user = await requireStudentUser();
  const profile = user.studentProfile;
  const universities = await getAcademicOptions();

  return (
    <AcademicProfileForm
      universities={universities.map((university) => ({
        faculties: university.faculties,
        id: university.id,
        levels: university.academicLevels,
        name: university.name,
      }))}
      matricLockedUntil={getNextMatricChangeDate(profile?.privateMetadata)}
      initialValues={{
        admissionYear: profile?.admissionYear ? String(profile.admissionYear) : "",
        departmentId: profile?.departmentId ?? "",
        facultyId: profile?.facultyId ?? "",
        levelId: profile?.levelId ?? "",
        matricNumber: profile?.matricNumber ?? "",
        universityId: profile?.universityId ?? "",
      }}
    />
  );
}
