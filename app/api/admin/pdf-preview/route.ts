import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

const allowedPdfUrls = new Set([
  "https://www.orimi.com/pdf-test.pdf",
  "https://www.rd.usda.gov/sites/default/files/pdf-sample_0.pdf",
  "https://ontheline.trincoll.edu/images/bookdown/sample-local-pdf.pdf",
  "https://pdfobject.com/pdf/sample.pdf",
]);

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required for file previews.`);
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

async function streamStoredFile({
  download,
  fileKey,
  fileName,
  mimeType,
  notFoundMessage,
}: {
  download: boolean;
  fileKey: string;
  fileName: string;
  mimeType: string | null;
  notFoundMessage: string;
}) {
  const bucketName = getBucketName();

  if (!bucketName) {
    return new Response("R2_BUCKET_NAME or S3_BUCKET_NAME is not configured.", {
      status: 500,
    });
  }

  const object = await getS3Client().send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
    }),
  );

  if (!object.Body) {
    return new Response(notFoundMessage, { status: 502 });
  }

  return new Response(object.Body.transformToWebStream(), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": getContentDisposition({
        download,
        fileName,
      }),
      "Content-Type": object.ContentType || mimeType || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: Request) {
  const admin = await requireAdminUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:admin-pdf-preview:${admin.id}`,
    limit: 120,
    message: "Too many preview requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const requestUrl = new URL(request.url);
  const targetUrl = requestUrl.searchParams.get("url");
  const resourceId = requestUrl.searchParams.get("resourceId");
  const submissionId = requestUrl.searchParams.get("submissionId");
  const download = requestUrl.searchParams.get("download") === "1";

  if (resourceId) {
    if (!isUuid(resourceId)) {
      return new Response("Invalid resource id.", { status: 400 });
    }

    const resourceFile = await prisma.resourceFile.findFirst({
      where: {
        resourceId,
        resource: {
          deletedAt: null,
        },
      },
      orderBy: { sortOrder: "asc" },
      select: {
        fileKey: true,
        fileName: true,
        mimeType: true,
      },
    });

    if (!resourceFile) {
      return new Response("Resource file not found.", { status: 404 });
    }

    return streamStoredFile({
      download,
      fileKey: resourceFile.fileKey,
      fileName: resourceFile.fileName,
      mimeType: resourceFile.mimeType,
      notFoundMessage: "Resource file is empty.",
    });
  }

  if (submissionId) {
    if (!isUuid(submissionId)) {
      return new Response("Invalid submission id.", { status: 400 });
    }

    const submissionFile = await prisma.resourceSubmissionFile.findFirst({
      where: {
        submissionId,
        submission: {
          deletedAt: null,
        },
      },
      orderBy: { sortOrder: "asc" },
      select: {
        fileKey: true,
        fileName: true,
        mimeType: true,
      },
    });

    if (!submissionFile) {
      return new Response("Submission file not found.", { status: 404 });
    }

    return streamStoredFile({
      download,
      fileKey: submissionFile.fileKey,
      fileName: submissionFile.fileName,
      mimeType: submissionFile.mimeType,
      notFoundMessage: "Submission file is empty.",
    });
  }

  if (!targetUrl || !allowedPdfUrls.has(targetUrl)) {
    return new Response("PDF URL is not allowed.", { status: 400 });
  }

  const response = await fetch(targetUrl, { cache: "no-store" });

  if (!response.ok || !response.body) {
    return new Response("Unable to fetch PDF.", { status: 502 });
  }

  const fileName = targetUrl.split("/").pop() || "submission-preview.pdf";

  return new Response(response.body, {
    headers: {
      "Content-Disposition": getContentDisposition({ download, fileName }),
      "Content-Type": response.headers.get("content-type") || "application/pdf",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
