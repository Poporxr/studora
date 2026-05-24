import { HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";

import {
  ResourceType,
  UploadedDocumentPurpose,
  UserRole,
} from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { sendResourceSubmissionReceivedEmail } from "@/lib/email/send-resource-submission-received-email";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";
import {
  getR2BucketName,
  getR2PublicUrl,
  sanitizeUploadFileName,
} from "@/lib/r2-presigned-upload";
import { resourceUploadTextSchema } from "@/lib/resource-upload-validation";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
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

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.username || user.email;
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
      courseId?: unknown;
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

    const { category, courseId, description, semester, title } = parsedFields.data;
    const course = courseId
      ? await prisma.course.findFirst({
          where: {
            id: courseId,
            deletedAt: null,
            universityId,
          },
          select: {
            code: true,
            id: true,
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
    const submission = await prisma.$transaction(async (tx) => {
      const uploadedDocument = await tx.uploadedDocument.create({
        data: {
          checksum: objectHead.ETag?.replace(/^"|"$/g, "") ?? null,
          fileKey,
          fileName,
          metadata: {
            originalName: fileName,
            semester,
          },
          mimeType: objectHead.ContentType ?? mimeType,
          ownerId: user.id,
          purpose: UploadedDocumentPurpose.RESOURCE_FILE,
          sizeBytes: fileSize,
          url: fileUrl,
        },
      });

      return tx.resourceSubmission.create({
        data: {
          courseId: course?.id ?? null,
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
    });
    await invalidateCacheScopes(["student-home", "student-search"]);
    let emailSent = false;

    try {
      await sendResourceSubmissionReceivedEmail({
        category,
        courseCode: course?.code ?? "",
        recipientEmail: user.email,
        recipientName: formatUserName(user),
        submissionTitle: title,
      });
      emailSent = true;
    } catch (emailError) {
      console.error("Resource upload confirmation email failed", emailError);
    }

    return NextResponse.json(
      {
        emailSent,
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
