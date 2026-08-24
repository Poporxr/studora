"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/auth/current-user";
import {
  enqueueUploadedDocumentEmbeddings,
  enqueueUploadedDocumentProcessing,
} from "@/lib/document-processing-jobs";
import { retryUploadedDocumentThumbnail } from "@/lib/pdf-processing-service";
import prisma from "@/lib/prisma";

type ResourceAiProcessingResult = {
  message: string;
  status: string;
};

export async function retryResourceAiProcessing(
  resourceId: string,
): Promise<ResourceAiProcessingResult> {
  await requireAdminUser();

  const resource = await prisma.resource.findFirst({
    where: { deletedAt: null, id: resourceId },
    select: {
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          uploadedDocument: {
            select: {
              _count: { select: { chunks: true } },
              id: true,
              processingError: true,
              processingStatus: true,
            },
          },
        },
        take: 1,
      },
      id: true,
    },
  });

  if (!resource) {
    throw new Error("Resource was not found.");
  }

  const document = resource.files[0]?.uploadedDocument;
  const uploadedDocumentId = document?.id;

  if (!uploadedDocumentId) {
    throw new Error("This resource has no uploaded document to process.");
  }

  const shouldRetryEmbeddings =
    document._count.chunks > 0 &&
    Boolean(
      document.processingError?.toLowerCase().includes("embedding") ||
        document.processingError?.toLowerCase().includes("timed out"),
    );

  const job = shouldRetryEmbeddings
    ? await enqueueUploadedDocumentEmbeddings(uploadedDocumentId)
    : await enqueueUploadedDocumentProcessing(
        uploadedDocumentId,
        "admin-resource-retry",
      );

  const refreshedDocument = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      processingStatus: true,
    },
  });

  if (!refreshedDocument) {
    throw new Error("Uploaded document was not found.");
  }

  revalidatePath(`/admin/resources/${resource.id}`);

  if (job.queued) {
    return {
      message: shouldRetryEmbeddings
        ? "Embedding retry was queued in the background."
        : "AI preparation was queued in the background.",
      status: "PENDING",
    };
  }

  return {
    message: "reason" in job ? job.reason : job.error || "Could not queue AI preparation.",
    status: refreshedDocument.processingStatus,
  };
}

export async function retryResourceThumbnailGeneration(
  resourceId: string,
): Promise<ResourceAiProcessingResult> {
  await requireAdminUser();

  const resource = await prisma.resource.findFirst({
    where: { deletedAt: null, id: resourceId },
    select: {
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          uploadedDocumentId: true,
        },
        take: 1,
      },
      id: true,
    },
  });

  if (!resource) {
    throw new Error("Resource was not found.");
  }

  const uploadedDocumentId = resource.files[0]?.uploadedDocumentId;

  if (!uploadedDocumentId) {
    throw new Error("This resource has no uploaded document to thumbnail.");
  }

  await retryUploadedDocumentThumbnail({
    source: "admin-resource-thumbnail-retry",
    uploadedDocumentId,
  });

  revalidatePath(`/admin/resources/${resource.id}`);

  return {
    message: "Thumbnail was regenerated.",
    status: "READY",
  };
}
