import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";
import {
  getAccessibleStudentResource,
  getRequestIpAddress,
} from "@/lib/student-resource-access";

export const runtime = "nodejs";

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required for resource files.`);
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

function getContentDisposition({
  download,
  fileName,
}: {
  download: boolean;
  fileName: string;
}) {
  const safeFileName = fileName.replace(/["\r\n]/g, "_");

  return `${download ? "attachment" : "inline"}; filename="${safeFileName}"`;
}

async function recordDownload({
  request,
  resourceId,
  userId,
}: {
  request: Request;
  resourceId: string;
  userId: string;
}) {
  await prisma.$transaction([
    prisma.resourceDownload.create({
      data: {
        userId,
        resourceId,
        ipAddress: getRequestIpAddress(request),
        userAgent: request.headers.get("user-agent"),
      },
    }),
    prisma.resource.update({
      where: { id: resourceId },
      data: {
        downloadCount: { increment: 1 },
      },
    }),
  ]);

  revalidateTag("student-resources", "max");
  revalidateTag("student-courses", "max");
  await invalidateCacheScopes([
    "student-home",
    "student-post",
    "student-resource",
    "student-search",
  ]);
}

export async function GET(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:resource-file:${user.id}`,
    limit: 80,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many file requests. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const requestUrl = new URL(request.url);
  const resourceId = requestUrl.searchParams.get("resourceId")?.trim();
  const download = requestUrl.searchParams.get("download") === "1";

  if (!resourceId) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const file = resource.files[0];

  if (!file) {
    if (download && resource.sourceUrl) {
      await recordDownload({
        request,
        resourceId: resource.id,
        userId: user.id,
      });

      return NextResponse.redirect(resource.sourceUrl);
    }

    return NextResponse.json({ error: "Resource file not found." }, { status: 404 });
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
      Key: file.fileKey,
    }),
  );

  if (!object.Body) {
    return NextResponse.json({ error: "Resource file is empty." }, { status: 502 });
  }

  if (download) {
    await recordDownload({
      request,
      resourceId: resource.id,
      userId: user.id,
    });
  }

  return new Response(object.Body.transformToWebStream(), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": getContentDisposition({
        download,
        fileName: file.fileName,
      }),
      "Content-Type": object.ContentType || file.mimeType || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
