import { HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";

import {
  ResourceType,
  UpdateType,
  UploadedDocumentProcessingStatus,
  UploadedDocumentPurpose,
  UserRole,
} from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import {
  enqueueUploadedDocumentPreviews,
  enqueueUploadedDocumentProcessing,
} from "@/lib/document-processing-jobs";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";
import {
  getR2BucketName,
  getR2PublicUrl,
  sanitizeUploadFileName,
} from "@/lib/r2-presigned-upload";
import { resourceUploadTextSchema } from "@/lib/resource-upload-validation";
import { createStudentNotification } from "@/lib/student-notification-delivery";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const COURSE_AUTO_VERIFY_USAGE_THRESHOLD = 5;
const resourceTypeByCategory: Record<string, ResourceType> = {
  Assignment: ResourceType.ASSIGNMENT,
  "Assignment Solution": ResourceType.ASSIGNMENT_SOLUTION,
  "Cheat Sheet": ResourceType.CHEAT_SHEET,
  "Code Template": ResourceType.CODE_TEMPLATE,
  Handout: ResourceType.HANDOUT,
  "Lab Manual": ResourceType.LAB_MANUAL,
  "Lecture Notes": ResourceType.LECTURE_NOTE,
  "Past Question Solution": ResourceType.PAST_QUESTION_SOLUTION,
  "Past Questions": ResourceType.PAST_QUESTION,
  Slides: ResourceType.SLIDE,
  "Student Notes": ResourceType.STUDENT_NOTE,
  Textbook: ResourceType.TEXTBOOK,
};

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required for resource uploads.`);
  }

  return value;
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

export async function POST(request: Request) {
  try {
    const user = await getCurrentDbUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (user.role !== UserRole.STUDENT) {
      return NextResponse.json({ error: "Students only." }, { status: 403 });
    }

    const limit = await rateLimit({
      key: `studora:ratelimit:resource-upload-complete:${user.id}`,
      limit: 8,
      windowSeconds: 60 * 60,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Upload limit reached. Try again later." },
        {
          headers: { "Retry-After": String(limit.resetSeconds) },
          status: 429,
        },
      );
    }

    const universityId = user.studentProfile?.universityId;

    if (!universityId) {
      return NextResponse.json(
        { error: "Complete onboarding before uploading resources." },
        { status: 400 },
      );
    }

    const payload = (await request.json().catch(() => null)) as {
      category?: unknown;
      checksum?: unknown;
      courseId?: unknown;
      courseLabel?: unknown;
      description?: unknown;
      fileKey?: unknown;
      fileName?: unknown;
      fileSize?: unknown;
      mimeType?: unknown;
      semester?: unknown;
      title?: unknown;
    } | null;
    const parsedFields = resourceUploadTextSchema.safeParse({
      category: typeof payload?.category === "string" ? payload.category : "",
      courseId: typeof payload?.courseId === "string" ? payload.courseId : "",
      courseLabel:
        typeof payload?.courseLabel === "string" ? payload.courseLabel : undefined,
      description:
        typeof payload?.description === "string" ? payload.description : "",
      semester: typeof payload?.semester === "string" ? payload.semester : "",
      title: typeof payload?.title === "string" ? payload.title : "",
    });

    if (!parsedFields.success) {
      return NextResponse.json(
        { error: parsedFields.error.issues[0]?.message ?? "Invalid upload details." },
        { status: 400 },
      );
    }

    const fileKey = typeof payload?.fileKey === "string" ? payload.fileKey : "";
    const fileName =
      typeof payload?.fileName === "string"
        ? sanitizeUploadFileName(payload.fileName)
        : "";
    const mimeType =
      typeof payload?.mimeType === "string" && payload.mimeType.trim()
        ? payload.mimeType.trim()
        : null;
    const checksum =
      typeof payload?.checksum === "string" &&
      /^[a-f0-9]{64}$/i.test(payload.checksum.trim())
        ? payload.checksum.trim().toLowerCase()
        : null;
    const fileSize =
      typeof payload?.fileSize === "number" ? payload.fileSize : Number.NaN;

    if (
      !fileKey ||
      !fileKey.startsWith(`resource-submissions/${user.id}/`) ||
      fileKey.includes("..")
    ) {
      return NextResponse.json({ error: "Invalid upload key." }, { status: 400 });
    }

    if (!fileName) {
      return NextResponse.json({ error: "File name is required." }, { status: 400 });
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Upload a file smaller than 50 MB." },
        { status: 400 },
      );
    }

    const bucketName = getR2BucketName();

    if (!bucketName) {
      return NextResponse.json(
        { error: "R2_BUCKET_NAME or S3_BUCKET_NAME is not configured." },
        { status: 500 },
      );
    }

    const existingDocument = await prisma.uploadedDocument.findFirst({
      where: { fileKey },
      select: { id: true },
    });

    if (existingDocument) {
      return NextResponse.json(
        { error: "This upload has already been submitted." },
        { status: 409 },
      );
    }

    const objectHead = await getS3Client().send(
      new HeadObjectCommand({
        Bucket: bucketName,
        Key: fileKey,
      }),
    );

    if (objectHead.ContentLength !== fileSize) {
      return NextResponse.json(
        { error: "Uploaded file size could not be verified." },
        { status: 400 },
      );
    }

    const { category, courseId, courseLabel, description, semester, title } =
      parsedFields.data;
    const storageChecksum = objectHead.ETag?.replace(/^"|"$/g, "") ?? null;
    const course = courseId
      ? await prisma.course.findFirst({
          where: {
            id: courseId,
            deletedAt: null,
            isActive: true,
            universityId,
          },
          select: {
            code: true,
            id: true,
            isVerified: true,
            usageCount: true,
          },
        })
      : null;

    if (courseId && !course) {
      return NextResponse.json(
        { error: "Selected course was not found." },
        { status: 400 },
      );
    }

    const fileUrl = getR2PublicUrl(fileKey);
    const { submission, uploadedDocumentId } = await prisma.$transaction(async (tx) => {
      const uploadedDocument = await tx.uploadedDocument.create({
        data: {
          checksum: checksum ?? storageChecksum,
          fileKey,
          fileName,
          metadata: {
            checksumSource: checksum ? "client-sha256" : "storage-etag",
            originalName: fileName,
            semester,
            storageChecksum,
          },
          mimeType: objectHead.ContentType ?? mimeType,
          ownerId: user.id,
          processingStatus: UploadedDocumentProcessingStatus.NOT_STARTED,
          purpose: UploadedDocumentPurpose.RESOURCE_FILE,
          sizeBytes: fileSize,
          url: fileUrl,
        },
      });

      const created = await tx.resourceSubmission.create({
        data: {
          courseId: course?.id ?? null,
          courseLabel: courseLabel || null,
          description,
          submitterId: user.id,
          tags: [category, semester].filter(Boolean),
          title,
          type: resourceTypeByCategory[category] ?? ResourceType.OTHER,
          universityId,
          files: {
            create: {
              fileKey,
              fileName,
              mimeType: objectHead.ContentType ?? mimeType,
              sizeBytes: fileSize,
              sortOrder: 0,
              uploadedDocumentId: uploadedDocument.id,
              url: fileUrl,
            },
          },
        },
        select: {
          id: true,
          status: true,
        },
      });

      if (course) {
        const nextUsageCount = course.usageCount + 1;
        await tx.course.update({
          where: { id: course.id },
          data: {
            usageCount: nextUsageCount,
            ...(!course.isVerified &&
            nextUsageCount >= COURSE_AUTO_VERIFY_USAGE_THRESHOLD
              ? { isVerified: true }
              : {}),
          },
        });
      }

      return { submission: created, uploadedDocumentId: uploadedDocument.id };
    });

    await invalidateCacheScopes(["student-home", "student-search"]);

    const processingJob = await enqueueUploadedDocumentProcessing(
      uploadedDocumentId,
      "student-submission-upload",
    ).catch((error) => {
      console.error("Resource upload document processing enqueue failed", error);
      return {
        queued: false as const,
        reason: "AI preparation could not be queued.",
      };
    });
    const previewJob = await enqueueUploadedDocumentPreviews(
      uploadedDocumentId,
      "student-submission-preview",
    ).catch((error) => {
      console.error("Resource upload document preview enqueue failed", error);
      return {
        queued: false as const,
        reason: "Document previews could not be queued.",
      };
    });

    let notificationSent = true;

    try {
      await createStudentNotification({
        actionUrl: "/student/home",
        body: `${title} was submitted for admin review.`,
        metadata: {
          category,
          courseCode: course?.code ?? "",
          previewsQueued: previewJob.queued,
          processingQueued: processingJob.queued,
          submissionId: submission.id,
          status: submission.status,
        },
        title: "Resource submitted",
        type: UpdateType.RESOURCE,
        userId: user.id,
      });
    } catch (notificationError) {
      notificationSent = false;
      console.error(
        "Resource upload completion in-app notification failed",
        notificationError,
      );
    }

    return NextResponse.json(
      {
        processingQueued: processingJob.queued,
        processingQueueMessage: processingJob.queued
          ? "Document processing was queued."
          : processingJob.reason,
        previewsQueued: previewJob.queued,
        notificationSent,
        submission,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error("Resource upload completion failed", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not submit this resource.",
      },
      { status: 500 },
    );
  }
}
