import { randomUUID } from "node:crypto";
import prisma from "@/lib/prisma";
import { Prisma, UserRole } from "@/app/generated/prisma/client";
import type { UserJSON } from "@clerk/nextjs/server";
import {
  StudentContentPolicyError,
  validateDisplayNamePart,
  validateMatricNumberPolicy,
  validateUsernamePolicy,
} from "@/lib/student-content-policy";

export class AuthSyncConflictError extends Error {
  status = 409;

  constructor(message: string) {
    super(message);
    this.name = "AuthSyncConflictError";
  }
}

type ClerkEmailAddress = {
  id: string;
  emailAddress: string;
  verification?: {
    status?: string | null;
  } | null;
};

type ClerkUserLike = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  imageUrl: string;
  primaryEmailAddressId: string | null;
  emailAddresses: ClerkEmailAddress[];
  publicMetadata: Record<string, unknown>;
  unsafeMetadata: Record<string, unknown>;
  lastSignInAt: number | null;
};

function getPrimaryEmail(user: ClerkUserLike) {
  return (
    user.emailAddresses.find((email) => email.id === user.primaryEmailAddressId) ??
    user.emailAddresses[0]
  );
}

function resolveRole(value: unknown) {
  return typeof value === "string" && value.toLowerCase() === "admin"
    ? UserRole.ADMIN
    : UserRole.STUDENT;
}

function stringOrNull(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function toInputJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function validDisplayNameOrNull(
  value: unknown,
  label: "First name" | "Last name",
) {
  const trimmed = stringOrNull(value);

  if (!trimmed) {
    return null;
  }

  const validation = validateDisplayNamePart(trimmed, label);

  if (!validation.ok) {
    throw new StudentContentPolicyError(validation.message);
  }

  return validation.value;
}

function validUsernameOrNull(value: unknown) {
  const trimmed = stringOrNull(value);

  if (!trimmed) {
    return null;
  }

  const validation = validateUsernamePolicy(trimmed);

  if (!validation.ok) {
    throw new StudentContentPolicyError(validation.message);
  }

  return validation.value || null;
}

export async function syncClerkUser(user: ClerkUserLike) {
  const primaryEmail = getPrimaryEmail(user);

  if (!primaryEmail?.emailAddress) {
    throw new Error("Clerk user does not have an email address.");
  }

  const email = primaryEmail.emailAddress.toLowerCase();
  const imageUrl = stringOrNull(user.imageUrl);
  const firstName = validDisplayNameOrNull(user.firstName, "First name");
  const lastName = validDisplayNameOrNull(user.lastName, "Last name");
  const username = validUsernameOrNull(user.username);
  const createData = {
    clerkId: user.id,
    email,
    firstName,
    lastName,
    username,
    imageUrl,
    role: resolveRole(user.publicMetadata.role),
    emailVerified: primaryEmail.verification?.status === "verified",
    lastSignInAt: user.lastSignInAt ? new Date(user.lastSignInAt) : null,
    deletedAt: null,
    onboardingDone:
      user.publicMetadata.onboardingComplete === true ||
      user.unsafeMetadata.onboardingComplete === true,
    metadata: toInputJson({
      public: user.publicMetadata,
      unsafe: user.unsafeMetadata,
    }),
  };
  const updateData = {
    ...createData,
    imageUrl: undefined,
  };

  let dbUser;

  try {
    dbUser = await prisma.user.upsert({
      where: { clerkId: user.id },
      create: createData,
      update: updateData,
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, clerkId: true },
    });

    if (!existingUser) {
      throw error;
    }

    if (existingUser.clerkId !== user.id) {
      throw new AuthSyncConflictError(
        "An account already exists for this email address.",
      );
    }

    dbUser = await prisma.user.update({
      where: { id: existingUser.id },
      data: updateData,
    });
  }

  // Self-heal: If Clerk metadata indicates onboarding is complete or contains academicProfile,
  // ensure the studentProfile table in Prisma is synced as well.
  const academicProfile =
    ((user.publicMetadata?.academicProfile ??
      user.unsafeMetadata?.academicProfile) as Record<string, unknown> | null) ?? null;

  if (academicProfile && typeof academicProfile.institutionId === "string") {
    const rawMatricNumber =
      (typeof user.unsafeMetadata?.matricNumber === "string" && user.unsafeMetadata.matricNumber) ||
      (typeof user.unsafeMetadata?.matno === "string" && user.unsafeMetadata.matno) ||
      `STU-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;

    try {
      await syncStudentProfile({
        createOnly: true,
        userId: dbUser.id,
        universityId: academicProfile.institutionId,
        matricNumber: rawMatricNumber,
        faculty: typeof academicProfile.faculty === "string" ? academicProfile.faculty : undefined,
        facultyId: typeof academicProfile.facultyId === "string" ? academicProfile.facultyId : null,
        department: typeof academicProfile.department === "string" ? academicProfile.department : undefined,
        departmentId: typeof academicProfile.departmentId === "string" ? academicProfile.departmentId : null,
        level: typeof academicProfile.level === "string" ? academicProfile.level : undefined,
        levelId: typeof academicProfile.levelId === "string" ? academicProfile.levelId : null,
        semester: typeof academicProfile.semester === "string" ? academicProfile.semester : undefined,
        semesterNumber: typeof academicProfile.semesterNumber === "number" ? academicProfile.semesterNumber : null,
        currentTermId: typeof academicProfile.currentTermId === "string" ? academicProfile.currentTermId : null,
      });
    } catch (err) {
      console.error("Failed to auto-sync student profile from Clerk metadata:", err);
    }
  }

  return dbUser;
}

export async function syncClerkWebhookUser(user: UserJSON) {
  return syncClerkUser({
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    username: user.username,
    imageUrl: user.image_url,
    primaryEmailAddressId: user.primary_email_address_id,
    emailAddresses: user.email_addresses.map((emailAddress) => ({
      id: emailAddress.id,
      emailAddress: emailAddress.email_address,
      verification: emailAddress.verification
        ? { status: emailAddress.verification.status }
        : null,
    })),
    publicMetadata: user.public_metadata,
    unsafeMetadata: user.unsafe_metadata,
    lastSignInAt: user.last_sign_in_at,
  });
}

export async function syncStudentProfile({
  createOnly = false,
  userId,
  universityId,
  matricNumber,
  faculty,
  facultyId,
  department,
  departmentId,
  level,
  levelId,
  semester,
  semesterNumber,
  currentTermId,
}: {
  createOnly?: boolean;
  userId: string;
  universityId?: string | null;
  matricNumber: string;
  faculty?: string;
  facultyId?: string | null;
  department?: string;
  departmentId?: string | null;
  level?: string;
  levelId?: string | null;
  semester?: string;
  semesterNumber?: number | null;
  currentTermId?: string | null;
}) {
  // Clerk metadata can lag behind Settings. Only repair a missing profile.
  if (createOnly) {
    const existing = await prisma.studentProfile.findUnique({ where: { userId } });
    if (existing) return existing;
  }
  const matricValidation = validateMatricNumberPolicy(matricNumber);

  if (!matricValidation.ok) {
    throw new StudentContentPolicyError(matricValidation.message);
  }

  const normalizedMatricNumber = matricValidation.value;

  const universityRecord = universityId
    ? await prisma.institution.findUnique({
        where: { id: universityId },
        select: { id: true },
      })
    : null;

  if (!universityRecord) {
    throw new Error("A university record is required before creating a student profile.");
  }

  const existingProfile = await prisma.studentProfile.findFirst({
    where: {
      universityId: universityRecord.id,
      matricNumber: normalizedMatricNumber,
      NOT: { userId },
    },
    select: { id: true },
  });

  if (existingProfile) {
    throw new AuthSyncConflictError(
      "This matric number is already linked to another account.",
    );
  }

  const shouldSyncAcademicProfile = Boolean(
    faculty ||
      facultyId ||
      department ||
      departmentId ||
      level ||
      levelId ||
      semester ||
      semesterNumber,
  );
  // Faculty, Department, and AcademicLevel are global/shared taxonomy now (not
  // scoped per-university) — only AcademicTerm remains university-scoped.
  const [facultyRecord, departmentRecord, levelRecord, currentTerm] =
    shouldSyncAcademicProfile
      ? await Promise.all([
          facultyId
            ? prisma.faculty.findFirst({
                where: { id: facultyId, deletedAt: null },
                select: { id: true },
              })
            : faculty
              ? prisma.faculty.findFirst({
                  where: { name: { equals: faculty, mode: "insensitive" }, deletedAt: null },
                  select: { id: true },
                })
              : null,
          departmentId
            ? prisma.department.findFirst({
                where: { id: departmentId, deletedAt: null },
                select: { id: true, facultyId: true },
              })
            : department
              ? prisma.department.findFirst({
                  where: {
                    name: { equals: department, mode: "insensitive" },
                    deletedAt: null,
                  },
                  select: { id: true, facultyId: true },
                })
              : null,
          levelId
            ? prisma.academicLevel.findFirst({
                where: { id: levelId },
                select: { id: true },
              })
            : level
              ? prisma.academicLevel.findFirst({
                  where: { name: { equals: level, mode: "insensitive" } },
                  select: { id: true },
                })
              : null,
          currentTermId
            ? prisma.academicTerm.findFirst({
                where: { id: currentTermId, universityId: universityRecord.id },
                select: { id: true },
              })
            : prisma.academicTerm.findFirst({
                where: { universityId: universityRecord.id, isCurrent: true },
                select: { id: true },
              }),
        ])
      : [null, null, null, null];

  // Auto-derive faculty from the selected department when the caller didn't
  // explicitly resolve one — mobile onboarding no longer asks for faculty.
  const resolvedFacultyId = facultyRecord?.id ?? departmentRecord?.facultyId ?? null;

  const resolvedSemesterNumber =
    semesterNumber ?? (semester?.toLowerCase().startsWith("second") ? 2 : 1);
  const academicData = shouldSyncAcademicProfile
    ? {
        facultyId: resolvedFacultyId,
        departmentId: departmentRecord?.id ?? null,
        levelId: levelRecord?.id ?? null,
        currentTermId: currentTerm?.id ?? null,
        semester: semester || semesterNumber ? resolvedSemesterNumber : null,
        privateMetadata: toInputJson({
          faculty,
          facultyId: resolvedFacultyId,
          department,
          departmentId: departmentRecord?.id ?? null,
          level,
          levelId: levelRecord?.id ?? null,
          semester,
          semesterNumber: resolvedSemesterNumber,
        }),
      }
    : {};

  return prisma.studentProfile.upsert({
    where: { userId },
    create: {
      userId,
      universityId: universityRecord.id,
      matricNumber: normalizedMatricNumber,
      ...academicData,
    },
    update: createOnly ? {} : {
      universityId: universityRecord.id,
      matricNumber: normalizedMatricNumber,
      ...academicData,
    },
  });
}
