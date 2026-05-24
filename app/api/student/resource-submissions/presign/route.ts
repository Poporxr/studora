import { NextResponse } from "next/server";

import { UserRole } from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { rateLimit } from "@/lib/redis";
import {
  createPresignedR2PutUrl,
  createResourceSubmissionFileKey,
  getR2BucketName,
  sanitizeUploadFileName,
} from "@/lib/r2-presigned-upload";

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

export async function POST(request: Request) {
  const user = await getCurrentDbUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Students only." }, { status: 403 });
  }

  const limit = await rateLimit({
    key: `studora:ratelimit:resource-upload-presign:${user.id}`,
    limit: 20,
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

  if (!user.studentProfile?.universityId) {
    return NextResponse.json(
      { error: "Complete onboarding before uploading resources." },
      { status: 400 },
    );
  }

  const payload = (await request.json().catch(() => null)) as {
    fileName?: unknown;
    fileSize?: unknown;
    mimeType?: unknown;
  } | null;
  const fileName =
    typeof payload?.fileName === "string"
      ? sanitizeUploadFileName(payload.fileName)
      : "";
  const mimeType =
    typeof payload?.mimeType === "string" && payload.mimeType.trim()
      ? payload.mimeType.trim()
      : "application/octet-stream";
  const fileSize =
    typeof payload?.fileSize === "number" ? payload.fileSize : Number.NaN;

  if (!fileName) {
    return NextResponse.json({ error: "File name is required." }, { status: 400 });
  }

  if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "Upload a file smaller than 50 MB." },
      { status: 400 },
    );
  }

  if (mimeType !== "application/octet-stream" && !allowedMimeTypes.has(mimeType)) {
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

  const fileKey = createResourceSubmissionFileKey({
    fileName,
    userId: user.id,
  });
  const uploadUrl = createPresignedR2PutUrl({
    bucketName,
    contentType: mimeType,
    fileKey,
  });

  return NextResponse.json(
    {
      fileKey,
      fileName,
      uploadHeaders: {
        "Content-Type": mimeType,
      },
      uploadUrl,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
