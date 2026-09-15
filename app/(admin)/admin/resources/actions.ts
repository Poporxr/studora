"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/auth/current-user";
import {
  enqueueUploadedDocumentPreviews,
  enqueueUploadedDocumentProcessing,
} from "@/lib/document-processing-jobs";
import { retryUploadedDocumentThumbnail } from "@/lib/pdf-processing-service";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";
import { suggestResourceDescriptionForUploadedDocument } from "@/lib/resource-description-suggestions";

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
              id: true,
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

  const job = await enqueueUploadedDocumentProcessing(
    uploadedDocumentId,
    "admin-resource-retry",
    { force: true },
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
      message: "AI preparation was queued in the background.",
      status: "PENDING",
    };
  }

  return {
    message: job.reason,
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

export async function retryResourcePreviewGeneration(
  resourceId: string,
): Promise<ResourceAiProcessingResult> {
  await requireAdminUser();

  const resource = await prisma.resource.findFirst({
    where: { deletedAt: null, id: resourceId },
    select: {
      files: {
        orderBy: { sortOrder: "asc" },
        select: { uploadedDocumentId: true },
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
    throw new Error("This resource has no uploaded document to generate feed images.");
  }

  const job = await enqueueUploadedDocumentPreviews(
    uploadedDocumentId,
    "admin-resource-preview-retry",
  );

  revalidatePath(`/admin/resources/${resource.id}`);

  return {
    message: "reason" in job ? job.reason : "Feed image regeneration was queued.",
    status: job.queued ? "PENDING" : "FAILED",
  };
}

async function revalidateResourceDescription(resourceId: string) {
  revalidatePath("/admin/resources");
  revalidatePath(`/admin/resources/${resourceId}`);
  revalidatePath("/student/home");
  revalidatePath("/student/resources");
  await invalidateCacheScopes([
    "student-home",
    "student-search", "mobile-search",
    "student-post",
    "student-resource",
    "student-course",
  ]);
}

export async function updateResourceDescription(
  resourceId: string,
  description: string,
): Promise<ResourceAiProcessingResult> {
  await requireAdminUser();
  const nextDescription = description.replace(/\s+/g, " ").trim();

  if (nextDescription.length > 300) {
    throw new Error("Description must be 300 characters or fewer.");
  }

  const resource = await prisma.resource.findFirst({
    where: { deletedAt: null, id: resourceId },
    select: { id: true },
  });

  if (!resource) {
    throw new Error("Resource was not found.");
  }

  await prisma.resource.update({
    data: { description: nextDescription || null },
    where: { id: resource.id },
  });

  await revalidateResourceDescription(resource.id);

  return {
    message: nextDescription
      ? "Resource description updated."
      : "Resource description cleared.",
    status: "READY",
  };
}

export async function generateResourceDescription(
  resourceId: string,
): Promise<ResourceAiProcessingResult & { description?: string; generated: boolean }> {
  await requireAdminUser();

  const resource = await prisma.resource.findFirst({
    where: { deletedAt: null, id: resourceId },
    select: {
      description: true,
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          uploadedDocument: {
            select: {
              _count: { select: { chunks: true, summaries: true } },
              id: true,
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

  const uploadedDocument = resource.files[0]?.uploadedDocument;

  if (!uploadedDocument) {
    throw new Error("This resource has no processed document to read from.");
  }

  if (uploadedDocument._count.chunks + uploadedDocument._count.summaries === 0) {
    throw new Error("Process the document before generating a description.");
  }

  const result = await suggestResourceDescriptionForUploadedDocument(
    uploadedDocument.id,
    {
      overwriteExisting: true,
      previousDescription: resource.description,
    },
  );

  if (result.status === "skipped") {
    return {
      generated: false,
      message: result.reason,
      status: "FAILED",
    };
  }

  await prisma.resource.update({
    data: { description: result.description },
    where: { id: resource.id },
  });

  await revalidateResourceDescription(resource.id);

  return {
    description: result.description,
    generated: true,
    message: "Resource description generated from the processed document.",
    status: "READY",
  };
}
