import { randomUUID } from "crypto";
import { createHash } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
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
import { resourceUploadTextSchema } from "@/lib/resource-upload-validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const allowedMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "application/zip",
  "application/x-zip-compressed",
]);

const resourceTypeByCategory: Record<string, ResourceType> = {
  "Assignment": ResourceType.ASSIGNMENT,
  "Assignment Solution": ResourceType.ASSIGNMENT_SOLUTION,
  "Cheat Sheet": ResourceType.CHEAT_SHEET,
  "Code Template": ResourceType.CODE_TEMPLATE,
  "Handout": ResourceType.HANDOUT,
  "Lab Manual": ResourceType.LAB_MANUAL,
  "Lecture Notes": ResourceType.LECTURE_NOTE,
  "Past Question Solution": ResourceType.PAST_QUESTION_SOLUTION,
  "Past Questions": ResourceType.PAST_QUESTION,
  "Slides": ResourceType.SLIDE,
  "Student Notes": ResourceType.STUDENT_NOTE,
  "Textbook": ResourceType.TEXTBOOK,
};

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required for resource uploads.`);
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

function getString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function sanitizeFileName(fileName: string) {
  return (
    fileName
      .trim()
      .replace(/[/\\?%*:|"<>]/g, "-")
      .replace(/\s+/g, " ")
      .slice(0, 160) || "resource-file"
  );
}

function getPublicUrl(fileKey: string) {
  const baseUrl = process.env.R2_PUBLIC_BASE_URL ?? process.env.S3_PUBLIC_BASE_URL;

  if (!baseUrl) {
    return null;
  }

  return `${baseUrl.replace(/\/$/, "")}/${fileKey}`;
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
      key: `studora:ratelimit:resource-upload:${user.id}`,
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

    const formData = await request.formData();
    const file = formData.get("file");
    const parsedFields = resourceUploadTextSchema.safeParse({
      category: getString(formData, "category"),
      courseId: getString(formData, "courseId"),
      description: getString(formData, "description"),
      semester: getString(formData, "semester"),
      title: getString(formData, "title"),
    });

    if (!parsedFields.success) {
      return NextResponse.json(
        { error: parsedFields.error.issues[0]?.message ?? "Invalid upload details." },
        { status: 400 },
      );
    }

    const { category, courseId, description, semester, title } = parsedFields.data;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A file is required." }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Upload a file smaller than 50 MB." },
        { status: 400 },
      );
    }

    if (file.type && !allowedMimeTypes.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type." },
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

    const safeFileName = sanitizeFileName(file.name);
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const checksum = createHash("sha256").update(fileBuffer).digest("hex");
    const fileKey = `resource-submissions/${user.id}/${randomUUID()}-${safeFileName}`;

    await getS3Client().send(
      new PutObjectCommand({
        Body: fileBuffer,
        Bucket: bucketName,
        CacheControl: "public, max-age=31536000, immutable",
        ContentType: file.type || "application/octet-stream",
        Key: fileKey,
        Metadata: {
          ownerId: user.id,
          purpose: "resource-submission",
        },
      }),
    );

    const fileUrl = getPublicUrl(fileKey);
    const submission = await prisma.$transaction(async (tx) => {
      const uploadedDocument = await tx.uploadedDocument.create({
        data: {
          checksum,
          fileKey,
          fileName: safeFileName,
          metadata: {
            originalName: file.name,
            semester,
          },
          mimeType: file.type || null,
          ownerId: user.id,
          purpose: UploadedDocumentPurpose.RESOURCE_FILE,
          sizeBytes: file.size,
          url: fileUrl,
        },
      });
      const createdSubmission = await tx.resourceSubmission.create({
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
              fileName: safeFileName,
              mimeType: file.type || null,
              sizeBytes: file.size,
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

      return createdSubmission;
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
    console.error("Resource upload failed", error);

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
