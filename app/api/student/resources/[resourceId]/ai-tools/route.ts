import { NextResponse } from "next/server";

import {
  ResourceStatus,
  ResourceVisibility,
  UploadedDocumentProcessingStatus,
} from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { getResourceAiTools } from "@/lib/resource-ai-tools";
import { processUploadedDocument } from "@/lib/uploaded-document-processing";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function getResourceForAi(resourceId: string) {
  return prisma.resource.findFirst({
    where: {
      deletedAt: null,
      id: resourceId,
      status: ResourceStatus.APPROVED,
      visibility: {
        in: [
          ResourceVisibility.PUBLIC,
          ResourceVisibility.STUDENTS_ONLY,
          ResourceVisibility.COURSE_ONLY,
        ],
      },
    },
    select: {
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          uploadedDocument: {
            select: {
              id: true,
              processingError: true,
              processingStatus: true,
            },
          },
        },
        take: 1,
      },
      id: true,
      title: true,
      type: true,
    },
  });
}

function startProcessingQuietly(uploadedDocumentId: string) {
  setTimeout(() => {
    processUploadedDocument(uploadedDocumentId).catch((error) => {
      console.error("Resource AI document processing failed", error);
    });
  }, 0);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ resourceId: string }> },
) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:resource-ai-tools:${user.id}`,
    limit: 120,
    message: "Too many AI tool checks. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const { resourceId } = await params;
  const resource = await getResourceForAi(resourceId);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const uploadedDocument = resource.files[0]?.uploadedDocument ?? null;
  const tools = getResourceAiTools(resource.type);

  return NextResponse.json(
    {
      document: uploadedDocument,
      resource: {
        id: resource.id,
        title: resource.title,
        type: resource.type,
      },
      tools,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ resourceId: string }> },
) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:resource-ai-process:${user.id}`,
    limit: 20,
    message: "Too many processing requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const { resourceId } = await params;
  const resource = await getResourceForAi(resourceId);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const uploadedDocument = resource.files[0]?.uploadedDocument ?? null;

  if (!uploadedDocument) {
    return NextResponse.json(
      { error: "This resource has no uploaded document to process." },
      { status: 400 },
    );
  }

  if (uploadedDocument.processingStatus === UploadedDocumentProcessingStatus.PENDING) {
    return NextResponse.json({
      document: uploadedDocument,
      started: false,
    });
  }

  startProcessingQuietly(uploadedDocument.id);

  return NextResponse.json({
    document: {
      ...uploadedDocument,
      processingError: null,
      processingStatus: UploadedDocumentProcessingStatus.PENDING,
    },
    started: true,
  });
}
