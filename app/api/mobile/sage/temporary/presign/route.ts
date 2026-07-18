import { NextResponse } from "next/server";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import {
  createPresignedR2PutUrl,
  createTemporaryPdfFileKey,
  getR2BucketName,
  sanitizeUploadFileName,
} from "@/lib/r2-presigned-upload";

export const runtime = "nodejs";

const MAX_TEMPORARY_PDF_BYTES = 20 * 1024 * 1024;

/** Presigned upload URL for an ad-hoc PDF the mobile user wants to chat about
 * (not a course resource submission) -- mirrors the website's
 * /api/student/tools/pdf-temporary-extraction/presign route. */
export async function POST(request: Request) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:mobile-sage-temporary-presign:${user.id}`,
    limit: 20,
    message: "Too many upload requests. Try again shortly.",
    windowSeconds: 60 * 60,
  });

  if (limited) return limited;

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
      uploadHeaders: { "Content-Type": "application/pdf" },
      uploadUrl,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
