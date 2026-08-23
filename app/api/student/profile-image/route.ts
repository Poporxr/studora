import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";

import { UploadedDocumentProcessingStatus, UploadedDocumentPurpose } from "@/app/generated/prisma/client";
import { checkApiRateLimit, getRateLimitIpKey } from "@/lib/api-rate-limit";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required for profile image delivery.`);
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

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const userId = requestUrl.searchParams.get("userId")?.trim();
  const imageId = requestUrl.searchParams.get("imageId")?.trim();
  const rateLimitKey = userId
    ? `user:${userId}`
    : `ip:${getRateLimitIpKey(request)}`;
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:profile-image:${rateLimitKey}`,
    limit: imageId ? 240 : 80,
    message: "Too many image requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  if (!userId) {
    return NextResponse.json({ error: "User id is required." }, { status: 400 });
  }

  const image = await prisma.uploadedDocument.findFirst({
    where: {
      deletedAt: null,
      ...(imageId ? { id: imageId } : {}),
      owner: {
        deletedAt: null,
        id: userId,
      },
      ownerId: userId,
      processingStatus: UploadedDocumentProcessingStatus.READY,
      purpose: UploadedDocumentPurpose.PROFILE_IMAGE,
    },
    orderBy: { createdAt: "desc" },
    select: {
      fileKey: true,
      mimeType: true,
    },
  });

  if (!image) {
    return NextResponse.json({ error: "Profile image not found." }, { status: 404 });
  }

  const bucketName = getBucketName();

  if (!bucketName) {
    return NextResponse.json(
      { error: "R2_BUCKET_NAME or S3_BUCKET_NAME is not configured." },
      { status: 500 },
    );
  }

  const object = await getS3Client().send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: image.fileKey,
    }),
  );

  if (!object.Body) {
    return NextResponse.json({ error: "Profile image is empty." }, { status: 502 });
  }

  return new Response(object.Body.transformToWebStream(), {
    headers: {
      "Cache-Control": imageId
        ? "public, max-age=31536000, immutable"
        : "private, no-store",
      "Content-Type": object.ContentType || image.mimeType || "image/jpeg",
      ...(imageId && object.ETag ? { ETag: object.ETag } : {}),
      "X-Content-Type-Options": "nosniff",
    },
  });
}
