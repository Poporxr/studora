"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/auth/current-user";
import { enqueueUploadedDocumentProcessing } from "@/lib/document-processing-jobs";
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
    throw new Error("This resource has no uploaded document to process.");
  }

  const job = await enqueueUploadedDocumentProcessing(
    uploadedDocumentId,
    "admin-resource-retry",
  );

  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      processingStatus: true,
    },
  });

  if (!document) {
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
    status: document.processingStatus,
  };
}
