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

function revalidateFacultyRoutes(faculty?: { code: string; id: string }) {
  revalidatePath("/admin/faculties");
  revalidatePath("/admin/departments");
  revalidatePath("/admin/courses");

  if (faculty) {
    revalidatePath(`/admin/faculties/${faculty.id}`);
    revalidatePath(`/admin/faculties/${faculty.code}`);
  }
}

function revalidateDepartmentRoutes(department?: { code: string; id: string }) {
  revalidatePath("/admin/departments");
  revalidatePath("/admin/courses");

  if (department) {
    revalidatePath(`/admin/departments/${department.id}`);
    revalidatePath(`/admin/departments/${department.code}`);
  }
}

function revalidateCourseRoutes(course?: { code: string; id: string }) {
  revalidatePath("/admin/courses");
  revalidatePath("/admin/resources");

  if (course) {
    revalidatePath(`/admin/courses/${course.id}`);
    revalidatePath(`/admin/courses/${course.code}`);
  }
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

  revalidateFacultyRoutes();

  return { success: true };
}

export async function updateFaculty(
  formData: FormData,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const facultyId = getString(formData, "facultyId");
  const name = getString(formData, "name");
  const code = normalizeCode(getString(formData, "code"));
  const description = getOptionalString(formData, "description");

  if (!facultyId || !name || !code) {
    return { error: "Faculty name and faculty code are required." };
  }

  const faculty = await prisma.faculty.findFirst({
    where: { deletedAt: null, id: facultyId },
    select: { code: true, id: true },
  });

  if (!faculty) {
    return { error: "Faculty was not found." };
  }

  try {
    const updatedFaculty = await prisma.faculty.update({
      where: { id: faculty.id },
      data: {
        code,
        description,
        isActive: getBooleanStatus(formData),
        name,
      },
      select: { code: true, id: true },
    });

    revalidateFacultyRoutes(faculty);
    revalidateFacultyRoutes(updatedFaculty);
  } catch (error) {
    const uniqueMessage = getUniqueConstraintMessage(error, "faculty");

    if (uniqueMessage) {
      return { error: uniqueMessage };
    }

    console.error("Update faculty failed", error);

    return { error: "Could not update this faculty." };
  }

  return { success: true };
}

export async function archiveFaculty(
  facultyId: string,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const faculty = await prisma.faculty.findFirst({
    where: { deletedAt: null, id: facultyId },
    select: { code: true, id: true },
  });

  if (!faculty) {
    return { error: "Faculty was not found." };
  }

  const archivedAt = new Date();

  try {
    await prisma.$transaction([
      prisma.faculty.update({
        where: { id: faculty.id },
        data: { deletedAt: archivedAt, isActive: false },
      }),
      prisma.department.updateMany({
        where: { deletedAt: null, facultyId: faculty.id },
        data: { deletedAt: archivedAt, isActive: false },
      }),
      prisma.course.updateMany({
        where: {
          deletedAt: null,
          OR: [
            { facultyId: faculty.id },
            { department: { facultyId: faculty.id } },
          ],
        },
        data: { deletedAt: archivedAt, isActive: false },
      }),
    ]);
  } catch (error) {
    console.error("Archive faculty failed", error);

    return { error: "Could not archive this faculty." };
  }

  revalidateFacultyRoutes(faculty);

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
      code: true,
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

  revalidateDepartmentRoutes();
  revalidateFacultyRoutes(faculty);

  return { success: true };
}

export async function updateDepartment(
  formData: FormData,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const departmentId = getString(formData, "departmentId");
  const facultyId = getString(formData, "facultyId");
  const name = getString(formData, "name");
  const code = normalizeCode(getString(formData, "code"));
  const description = getOptionalString(formData, "description");

  if (!departmentId || !facultyId || !name || !code) {
    return { error: "Faculty, department name, and department code are required." };
  }

  const [department, faculty] = await Promise.all([
    prisma.department.findFirst({
      where: { deletedAt: null, id: departmentId },
      select: {
        code: true,
        faculty: { select: { code: true, id: true } },
        id: true,
        universityId: true,
      },
    }),
    prisma.faculty.findFirst({
      where: { deletedAt: null, id: facultyId, isActive: true },
      select: { code: true, id: true, universityId: true },
    }),
  ]);

  if (!department) {
    return { error: "Department was not found." };
  }

  if (!faculty) {
    return { error: "Selected faculty was not found or is inactive." };
  }

  if (faculty.universityId !== department.universityId) {
    return {
      error: "Departments can only be moved between faculties in the same university.",
    };
  }

  try {
    const updatedDepartment = await prisma.$transaction(async (tx) => {
      const nextDepartment = await tx.department.update({
        where: { id: department.id },
        data: {
          code,
          description,
          facultyId: faculty.id,
          isActive: getBooleanStatus(formData),
          name,
        },
        select: { code: true, id: true },
      });

      await tx.course.updateMany({
        where: { deletedAt: null, departmentId: department.id },
        data: { facultyId: faculty.id },
      });

      return nextDepartment;
    });

    revalidateDepartmentRoutes(department);
    revalidateDepartmentRoutes(updatedDepartment);
    revalidateFacultyRoutes(department.faculty);
    revalidateFacultyRoutes(faculty);
  } catch (error) {
    const uniqueMessage = getUniqueConstraintMessage(error, "department");

    if (uniqueMessage) {
      return { error: uniqueMessage };
    }

    console.error("Update department failed", error);

    return { error: "Could not update this department." };
  }

  return { success: true };
}

export async function archiveDepartment(
  departmentId: string,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const department = await prisma.department.findFirst({
    where: { deletedAt: null, id: departmentId },
    select: {
      code: true,
      faculty: { select: { code: true, id: true } },
      id: true,
    },
  });

  if (!department) {
    return { error: "Department was not found." };
  }

  const archivedAt = new Date();

  try {
    await prisma.$transaction([
      prisma.department.update({
        where: { id: department.id },
        data: { deletedAt: archivedAt, isActive: false },
      }),
      prisma.course.updateMany({
        where: { deletedAt: null, departmentId: department.id },
        data: { deletedAt: archivedAt, isActive: false },
      }),
    ]);
  } catch (error) {
    console.error("Archive department failed", error);

    return { error: "Could not archive this department." };
  }

  revalidateDepartmentRoutes(department);
  revalidateFacultyRoutes(department.faculty);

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

  revalidateCourseRoutes();

  return { success: true };
}

export async function updateCourse(
  formData: FormData,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const courseId = getString(formData, "courseId");
  const facultyId = getOptionalString(formData, "facultyId");
  const departmentId = getOptionalString(formData, "departmentId");
  const levelId = getOptionalString(formData, "levelId");
  const title = getString(formData, "title");
  const code = normalizeCode(getString(formData, "code"));
  const description = getOptionalString(formData, "description");
  const creditUnits = parseOptionalInt(getString(formData, "creditUnits"));
  const semester = parseOptionalInt(getString(formData, "semester"));

  if (!courseId || !title || !code) {
    return { error: "Course title and course code are required." };
  }

  if (creditUnits !== null && (creditUnits < 0 || creditUnits > 30)) {
    return { error: "Credit units must be between 0 and 30." };
  }

  if (semester !== null && semester !== 1 && semester !== 2) {
    return { error: "Semester must be first or second semester." };
  }

  const course = await prisma.course.findFirst({
    where: { deletedAt: null, id: courseId },
    select: { code: true, id: true, universityId: true },
  });

  if (!course) {
    return { error: "Course was not found." };
  }

  const [faculty, department, level] = await Promise.all([
    facultyId
      ? prisma.faculty.findFirst({
          where: {
            deletedAt: null,
            id: facultyId,
            isActive: true,
            universityId: course.universityId,
          },
          select: { id: true },
        })
      : null,
    departmentId
      ? prisma.department.findFirst({
          where: {
            deletedAt: null,
            id: departmentId,
            isActive: true,
            universityId: course.universityId,
          },
          select: { facultyId: true, id: true },
        })
      : null,
    levelId
      ? prisma.academicLevel.findFirst({
          where: { id: levelId, universityId: course.universityId },
          select: { id: true },
        })
      : null,
  ]);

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
    const updatedCourse = await prisma.course.update({
      where: { id: course.id },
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
      },
      select: { code: true, id: true },
    });

    revalidateCourseRoutes(course);
    revalidateCourseRoutes(updatedCourse);
  } catch (error) {
    const uniqueMessage = getUniqueConstraintMessage(error, "course");

    if (uniqueMessage) {
      return { error: uniqueMessage };
    }

    console.error("Update course failed", error);

    return { error: "Could not update this course." };
  }

  return { success: true };
}

export async function archiveCourse(
  courseId: string,
): Promise<AcademicActionResult> {
  await requireAdminUser();

  const course = await prisma.course.findFirst({
    where: { deletedAt: null, id: courseId },
    select: { code: true, id: true },
  });

  if (!course) {
    return { error: "Course was not found." };
  }

  try {
    await prisma.course.update({
      where: { id: course.id },
      data: { deletedAt: new Date(), isActive: false },
    });
  } catch (error) {
    console.error("Archive course failed", error);

    return { error: "Could not archive this course." };
  }

  revalidateCourseRoutes(course);

  return { success: true };
}
