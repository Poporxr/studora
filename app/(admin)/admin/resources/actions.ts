"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { processUploadedDocument } from "@/lib/uploaded-document-processing";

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

  await processUploadedDocument(uploadedDocumentId);

  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      _count: {
        select: {
          chunks: true,
        },
      },
      processingError: true,
      processingStatus: true,
    },
  });

  if (!document) {
    throw new Error("Uploaded document was not found.");
  }

  revalidatePath(`/admin/resources/${resource.id}`);

  if (document.processingStatus === "READY") {
    return {
      message: `${document._count.chunks} chunk${
        document._count.chunks === 1 ? "" : "s"
      } saved for AI tools.`,
      status: document.processingStatus,
    };
  }

  if (document.processingStatus === "FAILED") {
    return {
      message: document.processingError ?? "AI preparation failed.",
      status: document.processingStatus,
    };
  }

  return {
    message: `AI preparation status: ${document.processingStatus.toLowerCase()}.`,
    status: document.processingStatus,
  };
}
