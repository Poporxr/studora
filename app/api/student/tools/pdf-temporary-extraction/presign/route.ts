import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  UploadedDocumentProcessingStatus,
  UploadedDocumentPurpose,
  UserRole,
  UserStatus,
} from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { rateLimit } from "@/lib/redis";
import {
  createPresignedR2PutUrl,
  getR2BucketName,
  sanitizeUploadFileName,
} from "@/lib/r2-presigned-upload";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

const requestSchema = z.object({
  fileName: z.string().trim().min(1),
  fileSize: z.number().int().positive().max(MAX_FILE_SIZE),
  mimeType: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentDbUser();

  if (!user || user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
    return NextResponse.json({ error: "Account is not active." }, { status: 403 });
  }

  const limit = await rateLimit({
    key: `studora:ratelimit:temporary-pdf-presign:${user.id}`,
    limit: 15,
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

  const payload = requestSchema.safeParse(await request.json().catch(() => null));

  if (!payload.success) {
    return NextResponse.json(
      { error: "A valid PDF file name and size under 20MB are required." },
      { status: 400 },
    );
  }

  const { fileName, fileSize, mimeType = "application/pdf" } = payload.data;
  const sanitizedName = sanitizeUploadFileName(fileName);

  if (!sanitizedName.toLowerCase().endsWith(".pdf") && mimeType !== "application/pdf") {
    return NextResponse.json(
      { error: "Only PDF uploads are supported." },
      { status: 415 },
    );
  }

  const bucketName = getR2BucketName();

  if (!bucketName) {
    return NextResponse.json(
      { error: "R2_BUCKET_NAME is not configured." },
      { status: 500 },
    );
  }

  const fileKey = `tool-inputs/${user.id}/${randomUUID()}-${sanitizedName}`;

  try {
    const uploadedDocument = await prisma.uploadedDocument.create({
      data: {
        fileKey,
        fileName: sanitizedName,
        mimeType,
        ownerId: user.id,
        processingStatus: UploadedDocumentProcessingStatus.NOT_STARTED,
        purpose: UploadedDocumentPurpose.TOOL_INPUT,
        sizeBytes: fileSize,
      },
      select: {
        id: true,
      },
    });

    const uploadUrl = createPresignedR2PutUrl({
      bucketName,
      contentType: mimeType,
      fileKey,
    });

    return NextResponse.json(
      {
        fileKey,
        uploadUrl,
        uploadedDocumentId: uploadedDocument.id,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error("[Temporary PDF Presign Error]", error);

    return NextResponse.json(
      { error: "Could not create upload url." },
      { status: 500 },
    );
  }
}
