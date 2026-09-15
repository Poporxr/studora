import { createHash, randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";

import {
  ModerationAction,
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
  UploadedDocumentPurpose,
} from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_FILE_SIZE = 50 * 1024 * 1024;

const allowedMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "image/jpeg",
  "image/png",
  "text/plain",
]);

const resourceTypeByCategory: Record<string, ResourceType> = {
  "Assignments": ResourceType.ASSIGNMENT,
  "Lecture Notes": ResourceType.LECTURE_NOTE,
  "Past Questions": ResourceType.PAST_QUESTION,
  "Slides": ResourceType.SLIDE,
  "Study Guide": ResourceType.HANDOUT,
};

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required for admin resource uploads.`);
  }

  return value;
}

function getBucketName() {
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

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);

  return slug || "resource";
}

function normalizeCourseCode(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

function getPublicUrl(fileKey: string) {
  const baseUrl = process.env.R2_PUBLIC_BASE_URL ?? process.env.S3_PUBLIC_BASE_URL;

  if (!baseUrl) {
    return null;
  }

  return `${baseUrl.replace(/\/$/, "")}/${fileKey}`;
}

async function getUniqueSlug(title: string) {
  const base = slugify(title);
  const candidate = `${base}-${randomUUID().slice(0, 8)}`;

  const existing = await prisma.resource.findUnique({
    where: { slug: candidate },
    select: { id: true },
  });

  return existing ? `${base}-${randomUUID().slice(0, 12)}` : candidate;
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdminUser();
    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:admin-resource-upload:${admin.id}`,
      limit: 20,
      message: "Too many admin upload attempts. Try again shortly.",
      windowSeconds: 60 * 60,
    });

    if (limited) return limited;

    const formData = await request.formData();
    const file = formData.get("file");
    const title = getString(formData, "title");
    const courseCode = normalizeCourseCode(getString(formData, "course"));
    const category = getString(formData, "category");
    const semester = getString(formData, "semester");
    const level = getString(formData, "level");
    const description = getString(formData, "description");

    if (!title || !courseCode || !category) {
      return NextResponse.json(
        { error: "Title, course, and category are required." },
        { status: 400 },
      );
    }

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

    const course = await prisma.course.findFirst({
      where: {
        code: courseCode,
        deletedAt: null,
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        universityId: true,
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: "No course was found for that course code." },
        { status: 400 },
      );
    }

    const bucketName = getBucketName();

    if (!bucketName) {
      return NextResponse.json(
        { error: "R2_BUCKET_NAME or S3_BUCKET_NAME is not configured." },
        { status: 500 },
      );
    }

    const safeFileName = sanitizeFileName(file.name);
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const checksum = createHash("sha256").update(fileBuffer).digest("hex");
    const fileKey = `resources/admin/${admin.id}/${randomUUID()}-${safeFileName}`;
    const now = new Date();

    await getS3Client().send(
      new PutObjectCommand({
        Body: fileBuffer,
        Bucket: bucketName,
        CacheControl: "public, max-age=31536000, immutable",
        ContentType: file.type || "application/octet-stream",
        Key: fileKey,
        Metadata: {
          ownerId: admin.id,
          purpose: "admin-resource",
        },
      }),
    );

    const fileUrl = getPublicUrl(fileKey);
    const slug = await getUniqueSlug(title);
    const uploadedResource = await prisma.$transaction(async (tx) => {
      const uploadedDocument = await tx.uploadedDocument.create({
        data: {
          checksum,
          fileKey,
          fileName: safeFileName,
          metadata: {
            category,
            courseCode,
            level,
            originalName: file.name,
            semester,
          },
          mimeType: file.type || null,
          ownerId: admin.id,
          purpose: UploadedDocumentPurpose.RESOURCE_FILE,
          sizeBytes: file.size,
          url: fileUrl,
        },
      });

      const resource = await tx.resource.create({
        data: {
          authorId: admin.id,
          courseId: course.id,
          description,
          files: {
            create: {
              fileKey,
              fileName: safeFileName,
              label: safeFileName,
              mimeType: file.type || null,
              sizeBytes: file.size,
              sortOrder: 0,
              uploadedDocumentId: uploadedDocument.id,
              url: fileUrl,
            },
          },
          metadata: {
            adminUpload: true,
            level,
            semester,
          },
          publishedAt: now,
          slug,
          status: ResourceStatus.APPROVED,
          tags: [category, semester, level].filter(Boolean),
          title,
          type: resourceTypeByCategory[category] ?? ResourceType.OTHER,
          universityId: course.universityId,
          verifiedAt: now,
          verifiedById: admin.id,
          visibility: ResourceVisibility.STUDENTS_ONLY,
        },
        select: {
          id: true,
          slug: true,
          title: true,
        },
      });

      await tx.resourceModerationEvent.create({
        data: {
          action: ModerationAction.APPROVED,
          actorId: admin.id,
          metadata: {
            courseCode,
            source: "admin-upload-modal",
          },
          note: "Created from admin resource upload modal.",
          resourceId: resource.id,
        },
      });

      return resource;
    });

    await invalidateCacheScopes(["student-home", "student-search", "mobile-search"]);

    return NextResponse.json(
      { resource: uploadedResource },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Admin resource upload failed", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not upload this resource.",
      },
      { status: 500 },
    );
  }
}
