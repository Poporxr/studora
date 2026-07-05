"use server";

import { revalidatePath } from "next/cache";

import {
  InstitutionOwnership,
  InstitutionRegulator,
  InstitutionType,
  Prisma,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export type CreateUniversityResult = {
  error?: string;
  success?: boolean;
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);

  return slug || "institution";
}

function parseEnumValue<T extends Record<string, string>>(
  enumObject: T,
  value: string,
  fallback: T[keyof T],
) {
  return value in enumObject ? (value as T[keyof T]) : fallback;
}

function inferRegulator(type: InstitutionType) {
  if (type === InstitutionType.POLYTECHNIC) {
    return InstitutionRegulator.NBTE;
  }

  if (type === InstitutionType.COLLEGE_OF_EDUCATION) {
    return InstitutionRegulator.NCCE;
  }

  return InstitutionRegulator.NUC;
}

function parseLocation(location: string) {
  const [city, state] = location
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return {
    city: city || null,
    state: state || city || null,
  };
}

function getUniqueConstraintMessage(error: unknown) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return "A university with this slug or code already exists.";
  }

  return null;
}

function getBooleanStatus(formData: FormData) {
  return getString(formData, "status") !== "inactive";
}

function revalidateUniversityRoutes(universityId?: string) {
  revalidatePath("/admin/universities");
  revalidatePath("/admin/faculties");
  revalidatePath("/admin/departments");
  revalidatePath("/admin/courses");
  revalidatePath("/api/nigerian-institutions");
  revalidatePath("/student/onboarding");
  revalidatePath("/student/settings/academic");

  if (universityId) {
    revalidatePath(`/admin/universities/${universityId}`);
  }
}

async function getAvailableInstitutionSlug(name: string) {
  const baseSlug = slugify(name);

  for (let suffix = 0; suffix < 50; suffix += 1) {
    const slug = suffix === 0 ? baseSlug : `${baseSlug}-${suffix + 1}`;
    const existing = await prisma.institution.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!existing) {
      return slug;
    }
  }

  return `${baseSlug}-${Date.now().toString(36)}`;
}

export async function createUniversity(
  formData: FormData,
): Promise<CreateUniversityResult> {
  await requireAdminUser();

  const name = getString(formData, "name");
  const shortName = getString(formData, "shortName").toUpperCase();
  const code = shortName.replace(/[^A-Z0-9]/g, "") || null;
  const type = parseEnumValue(
    InstitutionType,
    getString(formData, "type"),
    InstitutionType.UNIVERSITY,
  );
  const ownership = parseEnumValue(
    InstitutionOwnership,
    getString(formData, "ownership"),
    InstitutionOwnership.FEDERAL,
  );
  const location = getString(formData, "location");
  const website = getString(formData, "website");
  const description = getString(formData, "description");
  const { city, state } = parseLocation(location);

  if (!name || !shortName || !location) {
    return {
      error: "University name, short name, and location are required.",
    };
  }

  const slug = await getAvailableInstitutionSlug(name);

  try {
    await prisma.institution.create({
      data: {
        city,
        code,
        country: "Nigeria",
        description: description || null,
        isActive: true,
        isVerified: false,
        name,
        ownership,
        regulator: inferRegulator(type),
        shortName,
        slug,
        source: "admin",
        state,
        type,
        website: website || null,
      },
    });
  } catch (error) {
    const uniqueMessage = getUniqueConstraintMessage(error);

    if (uniqueMessage) {
      return { error: uniqueMessage };
    }

    console.error("Create university failed", error);

    return { error: "Could not create this university." };
  }

  revalidateUniversityRoutes();

  return { success: true };
}

export async function updateUniversity(
  formData: FormData,
): Promise<CreateUniversityResult> {
  await requireAdminUser();

  const universityId = getString(formData, "universityId");
  const name = getString(formData, "name");
  const shortName = getString(formData, "shortName").toUpperCase();
  const code = shortName.replace(/[^A-Z0-9]/g, "") || null;
  const type = parseEnumValue(
    InstitutionType,
    getString(formData, "type"),
    InstitutionType.UNIVERSITY,
  );
  const ownership = parseEnumValue(
    InstitutionOwnership,
    getString(formData, "ownership"),
    InstitutionOwnership.FEDERAL,
  );
  const location = getString(formData, "location");
  const website = getString(formData, "website");
  const description = getString(formData, "description");
  const { city, state } = parseLocation(location);

  if (!universityId || !name || !shortName || !location) {
    return {
      error: "University name, short name, and location are required.",
    };
  }

  const university = await prisma.institution.findFirst({
    where: { deletedAt: null, id: universityId },
    select: { id: true },
  });

  if (!university) {
    return { error: "University was not found." };
  }

  try {
    await prisma.institution.update({
      where: { id: university.id },
      data: {
        city,
        code,
        description: description || null,
        isActive: getBooleanStatus(formData),
        name,
        ownership,
        regulator: inferRegulator(type),
        shortName,
        state,
        type,
        website: website || null,
      },
    });
  } catch (error) {
    const uniqueMessage = getUniqueConstraintMessage(error);

    if (uniqueMessage) {
      return { error: uniqueMessage };
    }

    console.error("Update university failed", error);

    return { error: "Could not update this university." };
  }

  revalidateUniversityRoutes(university.id);

  return { success: true };
}

export async function archiveUniversity(
  universityId: string,
): Promise<CreateUniversityResult> {
  await requireAdminUser();

  const university = await prisma.institution.findFirst({
    where: { deletedAt: null, id: universityId },
    select: { id: true },
  });

  if (!university) {
    return { error: "University was not found." };
  }

  const archivedAt = new Date();

  try {
    await prisma.$transaction([
      prisma.institution.update({
        where: { id: university.id },
        data: { deletedAt: archivedAt, isActive: false },
      }),
      prisma.faculty.updateMany({
        where: { deletedAt: null, universityId: university.id },
        data: { deletedAt: archivedAt, isActive: false },
      }),
      prisma.department.updateMany({
        where: { deletedAt: null, universityId: university.id },
        data: { deletedAt: archivedAt, isActive: false },
      }),
      prisma.course.updateMany({
        where: { deletedAt: null, universityId: university.id },
        data: { deletedAt: archivedAt, isActive: false },
      }),
    ]);
  } catch (error) {
    console.error("Archive university failed", error);

    return { error: "Could not archive this university." };
  }

  revalidateUniversityRoutes(university.id);

  return { success: true };
}
