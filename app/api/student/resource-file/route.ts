import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";

import {
  ResourceStatus,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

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

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export async function GET(request: Request) {
  const user = await requireStudentUser();
  const requestUrl = new URL(request.url);
  const resourceId = requestUrl.searchParams.get("resourceId")?.trim();
  const download = requestUrl.searchParams.get("download") === "1";

  if (!resourceId) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }

  const resource = await prisma.resource.findFirst({
    where: {
      deletedAt: null,
      status: ResourceStatus.APPROVED,
      OR: [...(isUuid(resourceId) ? [{ id: resourceId }] : []), { slug: resourceId }],
    },
    select: {
      courseId: true,
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          fileKey: true,
          fileName: true,
          mimeType: true,
        },
        take: 1,
      },
      visibility: true,
    },
  });

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  if (resource.visibility === ResourceVisibility.ADMINS_ONLY) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  if (resource.visibility === ResourceVisibility.COURSE_ONLY) {
    const profileId = user.studentProfile?.id;
    const canAccessCourse =
      profileId && resource.courseId
        ? await prisma.courseEnrollment.findFirst({
            where: {
              courseId: resource.courseId,
              studentProfileId: profileId,
            },
            select: { id: true },
          })
        : null;

    if (!canAccessCourse) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }
  }

  const file = resource.files[0];

  if (!file) {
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
