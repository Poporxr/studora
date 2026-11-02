"use server";

import { createHash, randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { Prisma, UploadedDocumentProcessingStatus, UploadedDocumentPurpose } from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { moderateProfileImageCandidate } from "@/lib/moderation/reviews";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";
import {
  personalProfileSchema,
  getJsonFormPayload,
  validateProfileImageFile,
  type PersonalProfileValues,
  type SettingsActionState,
} from "../../settings/edit/schema";

async function revalidateProfile() {
  revalidatePath("/student", "layout");
  await invalidateCacheScopes([
    "student-home",
    "student-search",
    "student-post",
    "student-resource",
  ]);
}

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
  const baseUrl =
    process.env.R2_PUBLIC_BASE_URL ?? process.env.S3_PUBLIC_BASE_URL;

  if (!baseUrl) {
    return null;
  }

  return `${baseUrl.replace(/\/$/, "")}/${fileKey}`;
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
    throw new Error(
      "R2_PUBLIC_BASE_URL or S3_PUBLIC_BASE_URL is required for profile image uploads.",
    );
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
      processingStatus: UploadedDocumentProcessingStatus.PENDING,
      sizeBytes: file.size,
      url: publicUrl,
    },
    select: {
      id: true,
      url: true,
    },
  });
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
    // Validate only submitted fields so each profile setting can save independently.
    const parsed = personalProfileSchema.partial().strict().safeParse(payload);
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
        fieldErrors: {
          firstName: parsed.error.flatten().fieldErrors.firstName?.[0],
          lastName: parsed.error.flatten().fieldErrors.lastName?.[0],
          username: parsed.error.flatten().fieldErrors.username?.[0],
          bio: parsed.error.flatten().fieldErrors.bio?.[0],
        },
        message: "Fix the highlighted fields before saving.",
        status: "error",
      };
    }

    const changedValues: Partial<PersonalProfileValues> = {};
    if (
      parsed.data.firstName !== undefined &&
      parsed.data.firstName !== databaseValues.firstName
    )
      changedValues.firstName = parsed.data.firstName;
    if (
      parsed.data.lastName !== undefined &&
      parsed.data.lastName !== databaseValues.lastName
    )
      changedValues.lastName = parsed.data.lastName;
    if (
      parsed.data.username !== undefined &&
      parsed.data.username !== databaseValues.username
    )
      changedValues.username = parsed.data.username;
    if (parsed.data.bio !== undefined && parsed.data.bio !== databaseValues.bio)
      changedValues.bio = parsed.data.bio;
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
      ? await moderateProfileImageCandidate({
          documentId: uploadedImage.id,
          userId: user.id,
        })
      : null;
    if (moderatedImage && !moderatedImage.approved) {
      return {
        status: "error",
        message:
          "Your photo was not approved or could not be reviewed. Your current photo has not changed. Try another image or try again later.",
        fieldErrors: {
          profileImage:
            "This photo could not be approved. Choose another photo or try again later.",
        },
      };
    }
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

    await revalidateProfile();
    return { message: "Personal profile updated.", status: "success" };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Personal profile update failed", error);
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        status: "error",
        message: "Choose another username.",
        fieldErrors: { username: "This username is already taken." },
      };
    }
    return {
      message:
        "We could not update your profile. Your changes are still here. Please try again.",
      status: "error",
    };
  }
}
