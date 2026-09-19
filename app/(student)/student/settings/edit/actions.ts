"use server";

import { createHash, randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import type { ZodError, ZodType } from "zod";

import { Prisma, UploadedDocumentPurpose } from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { syncClerkUser } from "@/lib/auth/sync-clerk-user";
import { moderateProfileImageCandidate } from "@/lib/moderation/reviews";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";

import {
  type AcademicProfileValues,
  type AccountSettingsValues,
  type NotificationPreferencesValues,
  type PersonalProfileValues,
  type SettingsActionState,
  academicProfileSchema,
  accountSettingsSchema,
  getJsonFormPayload,
  notificationPreferencesSchema,
  personalProfileSchema,
  validateProfileImageFile,
} from "./schema";

type FieldErrors<T extends string> = SettingsActionState<T>["fieldErrors"];

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required for profile image uploads.`);
  }

  return value;
}

function getR2BucketName() {
  return process.env.R2_BUCKET_NAME ?? process.env.S3_BUCKET_NAME;
}

function getS3Client() {
  return new S3Client({
    credentials: {
      accessKeyId: getRequiredEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: getRequiredEnv("R2_SECRET_ACCESS_KEY"),
    },
    endpoint: getRequiredEnv("S3_API_ENDPOINT_URL"),
    forcePathStyle: true,
    region: process.env.R2_REGION ?? "auto",
  });
}

function sanitizeFileName(fileName: string) {
  return (
    fileName
      .trim()
      .replace(/[/\\?%*:|"<>]/g, "-")
      .replace(/\s+/g, " ")
      .slice(0, 120) || "profile-image"
  );
}

function getPublicUrl(fileKey: string) {
  const baseUrl = process.env.R2_PUBLIC_BASE_URL ?? process.env.S3_PUBLIC_BASE_URL;

  if (!baseUrl) {
    return null;
  }

  return `${baseUrl.replace(/\/$/, "")}/${fileKey}`;
}

function getJsonObject(value: Prisma.JsonValue | null | undefined) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {} as Record<string, unknown>;
  }

  return { ...value } as Record<string, unknown>;
}

function getString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function getPrimaryPhoneFromClerkUser(user: {
  phoneNumbers: { id: string; phoneNumber: string; verification?: { status?: string | null } | null }[];
  primaryPhoneNumberId: string | null;
}) {
  return (
    user.phoneNumbers.find((phone) => phone.id === user.primaryPhoneNumberId) ??
    user.phoneNumbers[0] ??
    null
  );
}

async function syncBackendClerkUser(clerkUser: Awaited<ReturnType<Awaited<ReturnType<typeof clerkClient>>["users"]["getUser"]>>) {
  return syncClerkUser({
    id: clerkUser.id,
    emailAddresses: clerkUser.emailAddresses.map((emailAddress) => ({
      id: emailAddress.id,
      emailAddress: emailAddress.emailAddress,
      verification: emailAddress.verification
        ? { status: emailAddress.verification.status }
        : null,
    })),
    firstName: clerkUser.firstName,
    imageUrl: clerkUser.imageUrl,
    lastName: clerkUser.lastName,
    lastSignInAt: clerkUser.lastSignInAt,
    primaryEmailAddressId: clerkUser.primaryEmailAddressId,
    publicMetadata: clerkUser.publicMetadata,
    unsafeMetadata: clerkUser.unsafeMetadata,
    username: clerkUser.username,
  });
}

function getBoolean(value: unknown, fallback = true) {
  return typeof value === "boolean" ? value : fallback;
}

function addOneMonth(date: Date) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  return next;
}

function getDateFromMetadata(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function flattenFieldErrors<T extends string>(error: ZodError) {
  const flattened = error.flatten().fieldErrors as Record<string, string[] | undefined>;
  const fieldErrors: FieldErrors<T> = {};

  for (const [field, messages] of Object.entries(flattened)) {
    const message = messages?.[0];

    if (message) {
      fieldErrors[field as T] = message;
    }
  }

  return fieldErrors;
}

function mergePayload<T extends Record<string, unknown>>(
  currentValues: T,
  payload: Record<string, unknown>,
) {
  return {
    ...currentValues,
    ...payload,
  };
}

function getChangedValues<T extends Record<string, unknown>>(
  currentValues: T,
  databaseValues: T,
) {
  const changedValues: Partial<T> = {};

  for (const key of Object.keys(currentValues) as (keyof T)[]) {
    if (currentValues[key] !== databaseValues[key]) {
      changedValues[key] = currentValues[key];
    }
  }

  return changedValues;
}

function parseMergedPayload<T extends Record<string, unknown>>(
  schema: ZodType<T>,
  databaseValues: T,
  payload: Record<string, unknown>,
) {
  return schema.safeParse(mergePayload(databaseValues, payload));
}

async function uploadProfileImage(file: File, userId: string) {
  if (file.size <= 0) {
    return null;
  }

  const imageError = validateProfileImageFile(file);

  if (imageError) {
    throw new Error(imageError);
  }

  const bucketName = getR2BucketName();

  if (!bucketName) {
    throw new Error("R2_BUCKET_NAME or S3_BUCKET_NAME is not configured.");
  }

  const safeFileName = sanitizeFileName(file.name);
  const fileBuffer = Buffer.from(await file.arrayBuffer());
  const checksum = createHash("sha256").update(fileBuffer).digest("hex");
  const fileKey = `avatars/${userId}/avatar-${randomUUID()}-${safeFileName}`;

  await getS3Client().send(
    new PutObjectCommand({
      Body: fileBuffer,
      Bucket: bucketName,
      CacheControl: "public, max-age=31536000, immutable",
      ContentType: file.type || "application/octet-stream",
      Key: fileKey,
      Metadata: {
        ownerId: userId,
        purpose: "profile-image",
      },
    }),
  );

  const publicUrl = getPublicUrl(fileKey);

  if (!publicUrl) {
    throw new Error("R2_PUBLIC_BASE_URL or S3_PUBLIC_BASE_URL is required for profile image uploads.");
  }

  return prisma.uploadedDocument.create({
    data: {
      checksum,
      fileKey,
      fileName: safeFileName,
      metadata: {
        originalName: file.name,
      },
      mimeType: file.type || null,
      ownerId: userId,
      purpose: UploadedDocumentPurpose.PROFILE_IMAGE,
      sizeBytes: file.size,
      url: publicUrl,
    },
    select: {
      id: true,
      url: true,
    },
  });
}

async function revalidateSettingsEdit() {
  revalidatePath("/student/settings");
  revalidatePath("/student/settings/profile");
  revalidatePath("/student/profile/edit");
  revalidatePath("/student/profile");
  revalidatePath("/student/settings/academic");
  revalidatePath("/student/settings/security");
  revalidatePath("/student/settings/preferences");
  revalidatePath("/student/settings/edit");
  revalidatePath("/student/settings/edit/personal");
  revalidatePath("/student/settings/edit/academic");
  revalidatePath("/student/settings/edit/account");
  revalidatePath("/student/settings/edit/preferences");
  revalidatePath("/student");
  await invalidateCacheScopes([
    "student-home",
    "student-search",
    "student-post",
    "student-resource",
  ]);
}

export async function updatePersonalProfile(
  _previousState: SettingsActionState<keyof PersonalProfileValues & string>,
  formData: FormData,
): Promise<SettingsActionState<keyof PersonalProfileValues & string>> {
  try {
    const user = await requireStudentUser();
    const profile = user.studentProfile;

    if (!profile) {
      return {
        message: "Complete onboarding before editing your profile.",
        status: "error",
      };
    }

    const databaseValues: PersonalProfileValues = {
      bio: profile.bio ?? "",
      firstName: user.firstName ?? "",
      lastName: user.lastName ?? "",
      username: user.username ?? "",
    };
    const payload = getJsonFormPayload(formData);
    const parsed = parseMergedPayload(
      personalProfileSchema,
      databaseValues,
      payload,
    );
    const profileImage = formData.get("profileImage");
    const hasProfileImageChange =
      profileImage instanceof File && profileImage.size > 0;
    const imageError = hasProfileImageChange
      ? validateProfileImageFile(profileImage)
      : null;

    if (imageError) {
      return {
        fieldErrors: { profileImage: imageError },
        message: imageError,
        status: "error",
      };
    }

    if (!parsed.success) {
      return {
        fieldErrors: flattenFieldErrors(parsed.error),
        message: "Fix the highlighted fields before saving.",
        status: "error",
      };
    }

    const changedValues = getChangedValues(parsed.data, databaseValues);
    const hasFieldChanges = Object.keys(changedValues).length > 0;

    if (!hasFieldChanges && !hasProfileImageChange) {
      return { message: "No profile changes to save.", status: "idle" };
    }

    if (changedValues.username) {
      const duplicate = await prisma.user.findFirst({
        where: {
          id: { not: user.id },
          username: changedValues.username,
        },
        select: { id: true },
      });

      if (duplicate) {
        return {
          fieldErrors: { username: "This username is already taken." },
          message: "Choose another username.",
          status: "error",
        };
      }
    }

    const uploadedImage =
      hasProfileImageChange && profileImage instanceof File
        ? await uploadProfileImage(profileImage, user.id)
        : null;
    const moderatedImage = uploadedImage
      ? await moderateProfileImageCandidate({ documentId: uploadedImage.id, userId: user.id })
      : null;
    const userData: Prisma.UserUpdateInput = {};
    const studentProfileData: Prisma.StudentProfileUpdateInput = {};
    const operations: Prisma.PrismaPromise<unknown>[] = [];

    if (changedValues.firstName !== undefined) {
      userData.firstName = changedValues.firstName;
    }

    if (changedValues.lastName !== undefined) {
      userData.lastName = changedValues.lastName;
    }

    if (changedValues.username !== undefined) {
      userData.username = changedValues.username || null;
    }

    if (moderatedImage?.approved && moderatedImage.url) {
      userData.imageUrl = moderatedImage.url;
    }

    if (changedValues.bio !== undefined) {
      studentProfileData.bio = changedValues.bio || null;
    }

    if (Object.keys(userData).length > 0) {
      operations.push(
        prisma.user.update({ where: { id: user.id }, data: userData }),
      );
    }

    if (Object.keys(studentProfileData).length > 0) {
      operations.push(
        prisma.studentProfile.update({
          where: { id: profile.id },
          data: studentProfileData,
        }),
      );
    }

    if (operations.length > 0) {
      await prisma.$transaction(operations);
    }

    await revalidateSettingsEdit();
    return { message: "Personal profile updated.", status: "success" };
  } catch (error) {
    console.error("Personal profile update failed", error);
    return {
      message:
        error instanceof Error
          ? error.message
          : "We could not update your profile. Try again.",
      status: "error",
    };
  }
}

export async function updateAcademicProfile(
  _previousState: SettingsActionState<keyof AcademicProfileValues & string>,
  formData: FormData,
): Promise<SettingsActionState<keyof AcademicProfileValues & string>> {
  try {
    const user = await requireStudentUser();
    const profile = user.studentProfile;

    if (!profile) {
      return {
        message: "Complete onboarding before editing your academic profile.",
        status: "error",
      };
    }

    const privateMetadata = getJsonObject(profile.privateMetadata);
    const databaseValues: AcademicProfileValues = {
      admissionYear: profile.admissionYear ? String(profile.admissionYear) : "",
      departmentId: profile.departmentId ?? "",
      facultyId: profile.facultyId ?? "",
      levelId: profile.levelId ?? "",
      matricNumber: profile.matricNumber ?? "",
      universityId: profile.universityId,
    };
    const parsed = parseMergedPayload(
      academicProfileSchema,
      databaseValues,
      getJsonFormPayload(formData),
    );

    if (!parsed.success) {
      return {
        fieldErrors: flattenFieldErrors(parsed.error),
        message: "Fix the highlighted fields before saving.",
        status: "error",
      };
    }

    const changedValues = getChangedValues(parsed.data, databaseValues);

    if (Object.keys(changedValues).length === 0) {
      return { message: "No academic changes to save.", status: "idle" };
    }

    const [university, faculty, department, level] = await Promise.all([
      prisma.institution.findFirst({
        where: {
          deletedAt: null,
          id: parsed.data.universityId,
          isActive: true,
        },
        select: { id: true },
      }),
      prisma.faculty.findFirst({
        where: {
          deletedAt: null,
          id: parsed.data.facultyId,
          isActive: true,
        },
        select: { id: true },
      }),
      prisma.department.findFirst({
        where: {
          deletedAt: null,
          facultyId: parsed.data.facultyId,
          id: parsed.data.departmentId,
          isActive: true,
        },
        select: { id: true },
      }),
      prisma.academicLevel.findFirst({
        where: {
          id: parsed.data.levelId,
        },
        select: { id: true },
      }),
    ]);

    if (!university || !faculty || !department || !level) {
      return {
        message: "Selected academic information does not match your institution.",
        status: "error",
      };
    }

    if (changedValues.matricNumber !== undefined) {
      const lastChangedAt = getDateFromMetadata(
        privateMetadata.matricNumberLastChangedAt,
      );
      const nextAllowedAt = lastChangedAt ? addOneMonth(lastChangedAt) : null;

      if (nextAllowedAt && nextAllowedAt > new Date()) {
        return {
          fieldErrors: {
            matricNumber: `Matric number can be changed again on ${nextAllowedAt.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}.`,
          },
          message: "Matric number is locked for now.",
          status: "error",
        };
      }

      const duplicateProfile = await prisma.studentProfile.findFirst({
        where: {
          id: { not: profile.id },
          matricNumber: parsed.data.matricNumber,
          universityId: parsed.data.universityId,
        },
        select: { id: true },
      });

      if (duplicateProfile) {
        return {
          fieldErrors: {
            matricNumber:
              "This matric number is already linked to another student.",
          },
          message: "Use a different matric number.",
          status: "error",
        };
      }

      privateMetadata.matricNumberLastChangedAt = new Date().toISOString();
    }

    const data: Prisma.StudentProfileUpdateInput = {};

    if (changedValues.universityId !== undefined) {
      data.university = { connect: { id: university.id } };
    }

    if (changedValues.facultyId !== undefined) {
      data.faculty = { connect: { id: faculty.id } };
    }

    if (changedValues.departmentId !== undefined) {
      data.department = { connect: { id: department.id } };
    }

    if (changedValues.levelId !== undefined) {
      data.level = { connect: { id: level.id } };
    }

    if (changedValues.matricNumber !== undefined) {
      data.matricNumber = parsed.data.matricNumber;
      data.privateMetadata = privateMetadata as Prisma.InputJsonValue;
    }

    if (changedValues.admissionYear !== undefined) {
      data.admissionYear = parsed.data.admissionYear
        ? Number(parsed.data.admissionYear)
        : null;
    }

    await prisma.studentProfile.update({
      where: { id: profile.id },
      data,
    });

    await revalidateSettingsEdit();
    return { message: "Academic profile updated.", status: "success" };
  } catch (error) {
    console.error("Academic profile update failed", error);
    return {
      message:
        error instanceof Error
          ? error.message
          : "We could not update your academic profile. Try again.",
      status: "error",
    };
  }
}

export async function updateAccountSettings(
  _previousState: SettingsActionState<keyof AccountSettingsValues & string>,
  formData: FormData,
): Promise<SettingsActionState<keyof AccountSettingsValues & string>> {
  try {
    const user = await requireStudentUser();
    const client = await clerkClient();
    const clerkUser = await client.users.getUser(user.clerkId);
    const primaryPhone = getPrimaryPhoneFromClerkUser(clerkUser);
    const databaseValues: AccountSettingsValues = {
      confirmPassword: "",
      currentPassword: "",
      email: user.email,
      newPassword: "",
      phone: user.phone ?? primaryPhone?.phoneNumber ?? "",
    };
    const parsed = parseMergedPayload(
      accountSettingsSchema,
      databaseValues,
      getJsonFormPayload(formData),
    );

    if (!parsed.success) {
      return {
        fieldErrors: flattenFieldErrors(parsed.error),
        message: "Fix the highlighted fields before saving.",
        status: "error",
      };
    }

    const changedValues = getChangedValues(parsed.data, databaseValues);
    const wantsPasswordChange = Boolean(parsed.data.newPassword);
    const hasContactChanges = Boolean(changedValues.email || changedValues.phone);

    if (!hasContactChanges && !wantsPasswordChange) {
      return { message: "No account changes to save.", status: "idle" };
    }

    if (wantsPasswordChange) {
      try {
        await client.users.verifyPassword({
          password: parsed.data.currentPassword,
          userId: user.clerkId,
        });
      } catch {
        return {
          fieldErrors: { currentPassword: "Current password is incorrect." },
          message: "Password was not updated.",
          status: "error",
        };
      }

      await client.users.updateUser(user.clerkId, {
        password: parsed.data.newPassword,
        signOutOfOtherSessions: true,
      });
    }

    if (changedValues.email) {
      await client.emailAddresses.createEmailAddress({
        emailAddress: parsed.data.email.toLowerCase(),
        primary: true,
        userId: user.clerkId,
        verified: false,
      });
    }

    if (changedValues.phone !== undefined) {
      if (parsed.data.phone) {
        await client.phoneNumbers.createPhoneNumber({
          phoneNumber: parsed.data.phone,
          primary: true,
          userId: user.clerkId,
          verified: false,
        });
      } else if (primaryPhone) {
        await client.phoneNumbers.deletePhoneNumber(primaryPhone.id);
      }
    }

    const updatedClerkUser = await client.users.getUser(user.clerkId);
    const syncedUser = await syncBackendClerkUser(updatedClerkUser);
    const syncedPrimaryPhone = getPrimaryPhoneFromClerkUser(updatedClerkUser);

    if (changedValues.phone !== undefined) {
      await prisma.user.update({
        where: { id: syncedUser.id },
        data: { phone: syncedPrimaryPhone?.phoneNumber ?? null },
      });
    }

    await revalidateSettingsEdit();

    return {
      message: "Account settings updated.",
      status: "success",
    };
  } catch (error) {
    console.error("Account settings update failed", error);
    return {
      message:
        error instanceof Error
          ? error.message
          : "We could not update your account settings. Try again.",
      status: "error",
    };
  }
}

export async function updateNotificationPreferences(
  _previousState: SettingsActionState<keyof NotificationPreferencesValues & string>,
  formData: FormData,
): Promise<SettingsActionState<keyof NotificationPreferencesValues & string>> {
  try {
    const user = await requireStudentUser();
    const metadata = getJsonObject(user.metadata);
    const notificationPreferences = getJsonObject(
      metadata.notificationPreferences as Prisma.JsonValue | null,
    );
    const databaseValues: NotificationPreferencesValues = {
      accountSecurity: getBoolean(notificationPreferences.accountSecurity),
      emailDigest: getBoolean(notificationPreferences.emailDigest),
      feedPreference: (() => {
        const value = getString(metadata.feedPreference);
        return value === "recent" || value === "department"
          ? value
          : "recommended";
      })(),
      resourceUpdates: getBoolean(notificationPreferences.resourceUpdates),
      themePreference: (() => {
        const value = getString(metadata.themePreference);
        return value === "light" || value === "dark" ? value : "system";
      })(),
      toolReminders: getBoolean(notificationPreferences.toolReminders),
    };
    const parsed = parseMergedPayload(
      notificationPreferencesSchema,
      databaseValues,
      getJsonFormPayload(formData),
    );

    if (!parsed.success) {
      return {
        fieldErrors: flattenFieldErrors(parsed.error),
        message: "Fix the highlighted preferences before saving.",
        status: "error",
      };
    }

    const changedValues = getChangedValues(parsed.data, databaseValues);

    if (Object.keys(changedValues).length === 0) {
      return { message: "No preference changes to save.", status: "idle" };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        metadata: {
          ...metadata,
          feedPreference: parsed.data.feedPreference,
          notificationPreferences: {
            accountSecurity: parsed.data.accountSecurity,
            emailDigest: parsed.data.emailDigest,
            resourceUpdates: parsed.data.resourceUpdates,
            toolReminders: parsed.data.toolReminders,
          },
          themePreference: parsed.data.themePreference,
        } as Prisma.InputJsonValue,
      },
    });

    await revalidateSettingsEdit();
    return { message: "Preferences updated.", status: "success" };
  } catch (error) {
    console.error("Notification preferences update failed", error);
    return {
      message:
        error instanceof Error
          ? error.message
          : "We could not update your preferences. Try again.",
      status: "error",
    };
  }
}
