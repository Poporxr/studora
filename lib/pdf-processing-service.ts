import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  createPresignedR2GetUrl,
  getR2BucketName,
} from "@/lib/r2-presigned-upload";

type PdfProcessingSource =
  | "admin-resource-retry"
  | "admin-submission-approval"
  | "admin-submission-retry"
  | string;

type PdfProcessingResponse = {
  chunkCount?: number;
  chunk_count?: number;
  chunks?: unknown[];
  detail?: string | null;
  error?: string | null;
  pageCount?: number;
  page_count?: number;
  sections?: unknown[];
  status?:
    | "READY"
    | "READY_WITH_WARNINGS"
    | "OCR_REQUIRED"
    | "LOW_CONFIDENCE_EXTRACTION"
    | "FAILED";
  summaries?: unknown[];
  uploadedDocumentId?: string;
  uploaded_document_id?: string;
  warnings?: string[];
};

function getPdfServiceUrl() {
  const value = process.env.PDF_SERVICE_URL;

  if (!value) {
    throw new Error("PDF_SERVICE_URL is required for PDF processing.");
  }

  return value.replace(/\/+$/, "");
}

function getPdfServiceTimeoutMs() {
  const raw =
    process.env.PDF_RESOURCE_PROCESSING_TIMEOUT_MS ??
    process.env.PDF_SERVICE_TIMEOUT_MS;
  const parsed = raw ? Number.parseInt(raw, 10) : 120_000;

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 120_000;
}

function isPdfDocument(document: { fileName: string; mimeType: string | null }) {
  const fileName = document.fileName.toLowerCase();
  const mimeType = document.mimeType?.toLowerCase() ?? "";

  return fileName.endsWith(".pdf") || mimeType.includes("pdf");
}

function getPdfTemporaryExtractionTimeoutMs() {
  const raw =
    process.env.PDF_TEMPORARY_EXTRACTION_TIMEOUT_MS ??
    process.env.PDF_SERVICE_TIMEOUT_MS;
  const parsed = raw ? Number.parseInt(raw, 10) : 60_000;

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 60_000;
}

function normalizeSecret(value: string) {
  const trimmed = value.trim();

  if (
    trimmed.length >= 2 &&
    trimmed[0] === trimmed[trimmed.length - 1] &&
    (trimmed[0] === "'" || trimmed[0] === "\"")
  ) {
    return trimmed.slice(1, -1).trim();
  }

  return trimmed;
}

async function copyChunksFromProcessedDuplicate(document: {
  checksum: string | null;
  id: string;
}) {
  if (!document.checksum) {
    return false;
  }

  const duplicate = await prisma.uploadedDocument.findFirst({
    where: {
      checksum: document.checksum,
      deletedAt: null,
      id: { not: document.id },
      processingStatus: UploadedDocumentProcessingStatus.READY,
    },
    select: {
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: {
          metadata: true,
          pageEnd: true,
          pageStart: true,
          text: true,
          tokenCount: true,
        },
      },
      id: true,
    },
  });

  if (!duplicate || duplicate.chunks.length === 0) {
    return false;
  }

  await prisma.$transaction([
    prisma.uploadedDocumentChunk.deleteMany({
      where: { uploadedDocumentId: document.id },
    }),
    prisma.uploadedDocumentChunk.createMany({
      data: duplicate.chunks.map((chunk, index) => ({
        chunkIndex: index,
        metadata: {
          copiedFromUploadedDocumentId: duplicate.id,
          ...(chunk.metadata &&
          typeof chunk.metadata === "object" &&
          !Array.isArray(chunk.metadata)
            ? chunk.metadata
            : {}),
        },
        pageEnd: chunk.pageEnd,
        pageStart: chunk.pageStart,
        text: chunk.text,
        tokenCount: chunk.tokenCount,
        uploadedDocumentId: document.id,
      })),
    }),
    prisma.uploadedDocument.update({
      data: {
        processedAt: new Date(),
        processingError: null,
        processingStatus: UploadedDocumentProcessingStatus.READY,
      },
      where: { id: document.id },
    }),
  ]);

  return true;
}

async function callPdfService({
  fileUrl,
  source,
  uploadedDocumentId,
}: {
  fileUrl: string;
  source: PdfProcessingSource;
  uploadedDocumentId: string;
}) {
  const rawSecret = process.env.INTERNAL_JOB_SECRET;

  if (!rawSecret) {
    throw new Error("INTERNAL_JOB_SECRET is required for PDF processing.");
  }

  const secret = normalizeSecret(rawSecret);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), getPdfServiceTimeoutMs());

  try {
    const response = await fetch(`${getPdfServiceUrl()}/process-resource`, {
      body: JSON.stringify({
        fileUrl,
        persist: true,
        source,
        uploadedDocumentId,
      }),
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
        "X-Internal-Job-Secret": secret,
      },
      method: "POST",
      signal: controller.signal,
    });

    const payload = (await response.json().catch(() => null)) as
      | PdfProcessingResponse
      | null;

    if (!response.ok) {
      throw new Error(
        payload?.error ||
          payload?.detail ||
          `PDF service returned ${response.status} while processing document.`,
      );
    }

    if (!payload) {
      throw new Error("PDF service returned an empty response.");
    }

    if (payload.status === "FAILED") {
      throw new Error(
        payload.error ||
          payload.detail ||
          "PDF service failed while processing this document.",
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("PDF service timed out while processing this document.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function getPdfServiceSecret() {
  const rawSecret = process.env.INTERNAL_JOB_SECRET;

  if (!rawSecret) {
    throw new Error("INTERNAL_JOB_SECRET is required for PDF processing.");
  }

  return normalizeSecret(rawSecret);
}

async function readPdfServiceResponse(response: Response) {
  const payload = (await response.json().catch(() => null)) as
    | PdfProcessingResponse
    | null;

  if (!response.ok) {
    throw new Error(
      payload?.error ||
        payload?.detail ||
        `PDF service returned ${response.status}.`,
    );
  }

  if (!payload) {
    throw new Error("PDF service returned an empty response.");
  }

  if (payload.status === "FAILED") {
    throw new Error(
      payload.error ||
        payload.detail ||
        "PDF service failed while extracting this document.",
    );
  }

  return payload;
}

export async function extractTemporaryPdfWithPdfService({
  file,
  source,
  uploadedDocumentId,
}: {
  file: File;
  source: string;
  uploadedDocumentId: string;
}) {
  const secret = getPdfServiceSecret();
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    getPdfTemporaryExtractionTimeoutMs(),
  );
  const formData = new FormData();

  formData.append("file", file);
  formData.append("source", source);
  formData.append("uploadedDocumentId", uploadedDocumentId);

  try {
    const response = await fetch(`${getPdfServiceUrl()}/extract-temporary/upload`, {
      body: formData,
      headers: {
        Authorization: `Bearer ${secret}`,
        "X-Internal-Job-Secret": secret,
      },
      method: "POST",
      signal: controller.signal,
    });

    return await readPdfServiceResponse(response);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("PDF service timed out while extracting this document.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function processUploadedDocumentWithPdfService({
  source,
  uploadedDocumentId,
}: {
  source: PdfProcessingSource;
  uploadedDocumentId: string;
}) {
  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      checksum: true,
      deletedAt: true,
      fileKey: true,
      fileName: true,
      id: true,
      mimeType: true,
    },
  });

  if (!document || document.deletedAt) {
    throw new Error("Uploaded document was not found.");
  }

  await prisma.uploadedDocument.update({
    data: {
      processingError: null,
      processingStatus: UploadedDocumentProcessingStatus.PENDING,
    },
    where: { id: document.id },
  });

  const copiedDuplicate = await copyChunksFromProcessedDuplicate(document);

  if (copiedDuplicate) {
    return {
      copiedDuplicate: true,
      status: "READY" as const,
    };
  }

  if (!isPdfDocument(document)) {
    await prisma.uploadedDocument.update({
      data: {
        processedAt: new Date(),
        processingError: "This file type is not supported for AI processing yet.",
        processingStatus: UploadedDocumentProcessingStatus.UNSUPPORTED,
      },
      where: { id: document.id },
    });

    return {
      copiedDuplicate: false,
      status: "UNSUPPORTED" as const,
    };
  }

  const bucketName = getR2BucketName();

  if (!bucketName) {
    throw new Error("R2_BUCKET_NAME or S3_BUCKET_NAME is not configured.");
  }

  const fileUrl = createPresignedR2GetUrl({
    bucketName,
    expiresInSeconds: 900,
    fileKey: document.fileKey,
  });
  const result = await callPdfService({
    fileUrl,
    source,
    uploadedDocumentId: document.id,
  });

  return {
    copiedDuplicate: false,
    error: result.error ?? null,
    status: result.status ?? "FAILED",
  };
}
