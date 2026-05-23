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
    return "A university with this name, slug, or code already exists.";
  }

  return null;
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

  revalidatePath("/admin/universities");

  return { success: true };
}
