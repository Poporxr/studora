"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export type AcademicActionResult = {
  error?: string;
  success?: boolean;
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function normalizeCode(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

function getOptionalString(formData: FormData, key: string) {
  const value = getString(formData, key);

  return value || null;
}

function getBooleanStatus(formData: FormData) {
  return getString(formData, "status") !== "inactive";
}

function getUniqueConstraintMessage(error: unknown, record: string) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return `A ${record} with this code or name already exists for the selected university.`;
  }

  return null;
}

function parseOptionalInt(value: string) {
  if (!value) return null;

  const parsed = Number.parseInt(value, 10);

  return Number.isFinite(parsed) ? parsed : null;
}

export async function createFaculty(
  formData: FormData,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const universityId = getString(formData, "universityId");
  const name = getString(formData, "name");
  const code = normalizeCode(getString(formData, "code"));
  const description = getOptionalString(formData, "description");

  if (!universityId || !name || !code) {
    return { error: "University, faculty name, and faculty code are required." };
  }

  const university = await prisma.institution.findFirst({
    where: { deletedAt: null, id: universityId, isActive: true },
    select: { id: true },
  });

  if (!university) {
    return { error: "Selected university was not found or is inactive." };
  }

  try {
    await prisma.faculty.create({
      data: {
        code,
        description,
        isActive: getBooleanStatus(formData),
        name,
        universityId,
      },
    });
  } catch (error) {
    const uniqueMessage = getUniqueConstraintMessage(error, "faculty");

    if (uniqueMessage) {
      return { error: uniqueMessage };
    }

    console.error("Create faculty failed", error);

    return { error: "Could not create this faculty." };
  }

  revalidatePath("/admin/faculties");
  revalidatePath("/admin/departments");
  revalidatePath("/admin/courses");

  return { success: true };
}

export async function createDepartment(
  formData: FormData,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const facultyId = getString(formData, "facultyId");
  const name = getString(formData, "name");
  const code = normalizeCode(getString(formData, "code"));
  const description = getOptionalString(formData, "description");

  if (!facultyId || !name || !code) {
    return { error: "Faculty, department name, and department code are required." };
  }

  const faculty = await prisma.faculty.findFirst({
    where: {
      deletedAt: null,
      id: facultyId,
    },
    select: {
      id: true,
      universityId: true,
    },
  });

  if (!faculty) {
    return { error: "Selected faculty was not found." };
  }

  try {
    await prisma.department.create({
      data: {
        code,
        description,
        facultyId: faculty.id,
        isActive: getBooleanStatus(formData),
        name,
        universityId: faculty.universityId,
      },
    });
  } catch (error) {
    const uniqueMessage = getUniqueConstraintMessage(error, "department");

    if (uniqueMessage) {
      return { error: uniqueMessage };
    }

    console.error("Create department failed", error);

    return { error: "Could not create this department." };
  }

  revalidatePath("/admin/departments");
  revalidatePath("/admin/courses");

  return { success: true };
}

export async function createCourse(
  formData: FormData,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const universityId = getString(formData, "universityId");
  const facultyId = getOptionalString(formData, "facultyId");
  const departmentId = getOptionalString(formData, "departmentId");
  const levelId = getOptionalString(formData, "levelId");
  const title = getString(formData, "title");
  const code = normalizeCode(getString(formData, "code"));
  const description = getOptionalString(formData, "description");
  const creditUnits = parseOptionalInt(getString(formData, "creditUnits"));
  const semester = parseOptionalInt(getString(formData, "semester"));

  if (!universityId || !title || !code) {
    return { error: "University, course title, and course code are required." };
  }

  if (creditUnits !== null && (creditUnits < 0 || creditUnits > 30)) {
    return { error: "Credit units must be between 0 and 30." };
  }

  if (semester !== null && semester !== 1 && semester !== 2) {
    return { error: "Semester must be first or second semester." };
  }

  const [university, faculty, department, level] = await Promise.all([
    prisma.institution.findFirst({
      where: { deletedAt: null, id: universityId, isActive: true },
      select: { id: true },
    }),
    facultyId
      ? prisma.faculty.findFirst({
          where: { deletedAt: null, id: facultyId, universityId },
          select: { id: true },
        })
      : null,
    departmentId
      ? prisma.department.findFirst({
          where: { deletedAt: null, id: departmentId, universityId },
          select: { facultyId: true, id: true },
        })
      : null,
    levelId
      ? prisma.academicLevel.findFirst({
          where: { id: levelId, universityId },
          select: { id: true },
        })
      : null,
  ]);

  if (!university) {
    return { error: "Selected university was not found or is inactive." };
  }

  if (facultyId && !faculty) {
    return { error: "Selected faculty does not belong to this university." };
  }

  if (departmentId && !department) {
    return { error: "Selected department does not belong to this university." };
  }

  if (facultyId && department && department.facultyId !== facultyId) {
    return {
      error: "Selected department does not belong to the selected faculty.",
    };
  }

  if (levelId && !level) {
    return { error: "Selected level does not belong to this university." };
  }

  try {
    await prisma.course.create({
      data: {
        code,
        creditUnits,
        departmentId: department?.id ?? null,
        description,
        facultyId: faculty?.id ?? department?.facultyId ?? null,
        isActive: getBooleanStatus(formData),
        levelId: level?.id ?? null,
        semester,
        title,
        universityId,
      },
    });
  } catch (error) {
    const uniqueMessage = getUniqueConstraintMessage(error, "course");

    if (uniqueMessage) {
      return { error: uniqueMessage };
    }

    console.error("Create course failed", error);

    return { error: "Could not create this course." };
  }

  revalidatePath("/admin/courses");

  return { success: true };
}
