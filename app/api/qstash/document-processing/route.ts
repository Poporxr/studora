import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { NextResponse } from "next/server";

import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import {
  enqueueUploadedDocumentEmbeddings,
  enqueueUploadedDocumentPreviews,
} from "@/lib/document-processing-jobs";
import { processUploadedDocumentWithPdfService } from "@/lib/pdf-processing-service";
import prisma from "@/lib/prisma";
import { suggestResourceDescriptionForUploadedDocument } from "@/lib/resource-description-suggestions";

export const runtime = "nodejs";
export const maxDuration = 300;

type DocumentProcessingJobBody = {
  force?: boolean;
	source?: string;
	uploadedDocumentId?: string;
};

type ParsedDocumentProcessingJobBody = {
  force: boolean;
	source?: string;
	uploadedDocumentId: string;
};

async function parseJobBody(
  request: Request,
): Promise<ParsedDocumentProcessingJobBody | null> {
	const body = (await request
		.json()
		.catch(() => null)) as DocumentProcessingJobBody | null;

	if (!body || typeof body.uploadedDocumentId !== "string") {
		return null;
	}

	return {
    force: body.force === true,
    source: body.source,
    uploadedDocumentId: body.uploadedDocumentId,
  };
}

async function enqueuePreviewsForPersistentDocument(uploadedDocumentId: string) {
  const previewDocument = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      resourceFiles: { select: { id: true }, take: 1 },
      submissionFiles: { select: { id: true }, take: 1 },
    },
  });

  if (
    !previewDocument ||
    (previewDocument.resourceFiles.length === 0 &&
      previewDocument.submissionFiles.length === 0)
  ) {
    return;
  }

  await enqueueUploadedDocumentPreviews(
    uploadedDocumentId,
    "student-submission-preview",
  ).catch((error) => {
    console.error("[qstash-document-processing] preview enqueue failed", {
      error: error instanceof Error ? error.message : error,
      uploadedDocumentId,
    });
  });
}

async function handler(request: Request) {
  const body = await parseJobBody(request);

  if (!body) {
    return NextResponse.json(
      { error: "uploadedDocumentId is required." },
      { status: 400 },
    );
  }

  console.info("[qstash-document-processing] received", {
    source: body.source ?? "unknown",
    uploadedDocumentId: body.uploadedDocumentId,
  });

  const existingDoc = await prisma.uploadedDocument.findUnique({
    where: { id: body.uploadedDocumentId },
    select: { processingStatus: true, _count: { select: { chunks: true } } },
  });

  const terminalStatuses: UploadedDocumentProcessingStatus[] = [
    UploadedDocumentProcessingStatus.READY,
    UploadedDocumentProcessingStatus.READY_WITH_WARNINGS,
    UploadedDocumentProcessingStatus.OCR_REQUIRED,
    UploadedDocumentProcessingStatus.LOW_CONFIDENCE_EXTRACTION,
    UploadedDocumentProcessingStatus.UNSUPPORTED,
    UploadedDocumentProcessingStatus.FAILED,
  ];

  if (
    !body.force &&
    existingDoc &&
    terminalStatuses.includes(existingDoc.processingStatus)
  ) {
    console.info("[qstash-document-processing] skipping already processed document", {
      processingStatus: existingDoc.processingStatus,
      uploadedDocumentId: body.uploadedDocumentId,
    });

    let descriptionSuggested = false;
    await enqueuePreviewsForPersistentDocument(body.uploadedDocumentId);

    if (existingDoc._count.chunks > 0) {
      const suggestion = await suggestResourceDescriptionForUploadedDocument(
        body.uploadedDocumentId,
      ).catch((error) => {
        console.error("[qstash-document-processing] description suggestion failed", {
          error: error instanceof Error ? error.message : error,
          uploadedDocumentId: body.uploadedDocumentId,
        });
        return null;
      });
      descriptionSuggested = suggestion?.status === "generated";
      await enqueueUploadedDocumentEmbeddings(body.uploadedDocumentId);
    }

    return NextResponse.json({
      chunkCount: existingDoc._count.chunks,
      descriptionSuggested,
      processed: existingDoc.processingStatus === UploadedDocumentProcessingStatus.READY,
      processingStatus: existingDoc.processingStatus,
      uploadedDocumentId: body.uploadedDocumentId,
    });
  }

  try {
    await enqueuePreviewsForPersistentDocument(body.uploadedDocumentId);

    await processUploadedDocumentWithPdfService({
      source: body.source ?? "unknown",
      uploadedDocumentId: body.uploadedDocumentId,
    });

    const document = await prisma.uploadedDocument.findUnique({
      where: { id: body.uploadedDocumentId },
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

    console.info("[qstash-document-processing] finished", {
      chunkCount: document?._count.chunks ?? 0,
      processingStatus: document?.processingStatus ?? "missing",
      uploadedDocumentId: body.uploadedDocumentId,
    });

    let descriptionSuggested = false;

    if (document && document._count.chunks > 0) {
      const suggestion = await suggestResourceDescriptionForUploadedDocument(
        body.uploadedDocumentId,
      ).catch((error) => {
        console.error("[qstash-document-processing] description suggestion failed", {
          error: error instanceof Error ? error.message : error,
          uploadedDocumentId: body.uploadedDocumentId,
        });
        return null;
      });
      descriptionSuggested = suggestion?.status === "generated";
      await enqueueUploadedDocumentEmbeddings(body.uploadedDocumentId);
    }

    return NextResponse.json({
      chunkCount: document?._count.chunks ?? 0,
      descriptionSuggested,
      processed: document?.processingStatus === UploadedDocumentProcessingStatus.READY,
      processingError: document?.processingError ?? null,
      processingStatus: document?.processingStatus ?? null,
      uploadedDocumentId: body.uploadedDocumentId,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Document processing failed.";

    if (message === "Uploaded document is already being processed.") {
      console.warn("[qstash-document-processing] skipping concurrent processing", {
        error: message,
        uploadedDocumentId: body.uploadedDocumentId,
      });
      // Return 409 so QStash can back off and retry later, but DO NOT mark as FAILED
      return NextResponse.json({ error: message }, { status: 409 });
    }

    await prisma.uploadedDocument.update({
      data: {
        processedAt: new Date(),
        processingError: message,
        processingStatus: UploadedDocumentProcessingStatus.FAILED,
      },
      where: { id: body.uploadedDocumentId },
    });

    console.error("[qstash-document-processing] failed", {
      error: message,
      uploadedDocumentId: body.uploadedDocumentId,
    });

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
	return verifySignatureAppRouter(handler, {
		clockTolerance: 300,
	})(request);
}
