import prisma from "@/lib/prisma";
import { Prisma, UserRole } from "@/app/generated/prisma/client";
import type { UserJSON } from "@clerk/nextjs/server";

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

export async function syncClerkUser(user: ClerkUserLike) {
  const primaryEmail = getPrimaryEmail(user);

  if (!primaryEmail?.emailAddress) {
    throw new Error("Clerk user does not have an email address.");
  }

  const email = primaryEmail.emailAddress.toLowerCase();
  const data = {
    clerkId: user.id,
    email,
    firstName: user.firstName,
    lastName: user.lastName,
    username: stringOrNull(user.username),
    imageUrl: stringOrNull(user.imageUrl),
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

  try {
    return await prisma.user.upsert({
      where: { clerkId: user.id },
      create: data,
      update: data,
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

    return prisma.user.update({
      where: { id: existingUser.id },
      data,
    });
  }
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
  userId,
  matricNumber,
  faculty,
  department,
  level,
  semester,
}: {
  userId: string;
  matricNumber: string;
  faculty?: string;
  department?: string;
  level?: string;
  semester?: string;
}) {
  const existingProfile = await prisma.studentProfile.findFirst({
    where: {
      matricNumber,
      NOT: { userId },
    },
    select: { id: true },
  });

  if (existingProfile) {
    throw new AuthSyncConflictError(
      "This matric number is already linked to another account.",
    );
  }

  const shouldSyncAcademicProfile = Boolean(faculty || department || level || semester);
  const [facultyRecord, departmentRecord, levelRecord, currentTerm] =
    shouldSyncAcademicProfile
      ? await Promise.all([
          faculty
            ? prisma.faculty.findFirst({
                where: { name: { equals: faculty, mode: "insensitive" }, deletedAt: null },
                select: { id: true },
              })
            : null,
          department
            ? prisma.department.findFirst({
                where: {
                  name: { equals: department, mode: "insensitive" },
                  deletedAt: null,
                },
                select: { id: true },
              })
            : null,
          level
            ? prisma.academicLevel.findFirst({
                where: { name: { equals: level, mode: "insensitive" } },
                select: { id: true },
              })
            : null,
          prisma.academicTerm.findFirst({
            where: { isCurrent: true },
            select: { id: true },
          }),
        ])
      : [null, null, null, null];

  const semesterNumber = semester?.toLowerCase().startsWith("second") ? 2 : 1;
  const academicData = shouldSyncAcademicProfile
    ? {
        facultyId: facultyRecord?.id ?? null,
        departmentId: departmentRecord?.id ?? null,
        levelId: levelRecord?.id ?? null,
        currentTermId: currentTerm?.id ?? null,
        semester: semester ? semesterNumber : null,
        privateMetadata: toInputJson({
          faculty,
          department,
          level,
          semester,
        }),
      }
    : {};

  return prisma.studentProfile.upsert({
    where: { userId },
    create: {
      userId,
      matricNumber,
      ...academicData,
    },
    update: {
      matricNumber,
      ...academicData,
    },
  });
}
