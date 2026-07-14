import { NextResponse } from "next/server";

import { UserRole, UserStatus } from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import {
  createPresignedR2PutUrl,
  createTemporaryPdfFileKey,
  getR2BucketName,
  sanitizeUploadFileName,
} from "@/lib/r2-presigned-upload";

export const runtime = "nodejs";

const MAX_TEMPORARY_PDF_BYTES = 20 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getCurrentDbUser();

  if (!user || user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
    return NextResponse.json({ error: "Account is not active." }, { status: 403 });
  }

  const rateLimitResponse = await checkApiRateLimit({
    key: `studora:ratelimit:temporary-pdf-extraction-presign:${user.id}`,
    limit: 20,
    message: "Too many upload requests. Try again shortly.",
    windowSeconds: 60 * 60,
  });

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const payload = (await request.json().catch(() => null)) as {
    fileName?: unknown;
    fileSize?: unknown;
  } | null;
  const fileName =
    typeof payload?.fileName === "string" ? sanitizeUploadFileName(payload.fileName) : "";
  const fileSize = typeof payload?.fileSize === "number" ? payload.fileSize : Number.NaN;

  if (!fileName.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json({ error: "Only PDF uploads are supported right now." }, { status: 415 });
  }

  if (!Number.isFinite(fileSize) || fileSize <= 0) {
    return NextResponse.json({ error: "Uploaded PDF is empty." }, { status: 400 });
  }

  if (fileSize > MAX_TEMPORARY_PDF_BYTES) {
    return NextResponse.json({ error: "Upload a PDF smaller than 20 MB." }, { status: 413 });
  }

  const bucketName = getR2BucketName();

  if (!bucketName) {
    return NextResponse.json(
      { error: "R2_BUCKET_NAME or S3_BUCKET_NAME is not configured." },
      { status: 500 },
    );
  }

  const fileKey = createTemporaryPdfFileKey({ fileName, userId: user.id });
  const uploadUrl = createPresignedR2PutUrl({
    bucketName,
    contentType: "application/pdf",
    fileKey,
  });

  return NextResponse.json(
    {
      fileKey,
      uploadHeaders: {
        "Content-Type": "application/pdf",
      },
      uploadUrl,
    },
    {
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
