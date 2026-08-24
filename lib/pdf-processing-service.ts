import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  createPresignedR2GetUrl,
  createPresignedR2PutUrl,
  getR2BucketName,
  getR2PublicUrl,
  uploadBufferToR2,
} from "@/lib/r2-presigned-upload";

const PDF_PREVIEW_PAGE_LIMIT = 10;
const PDF_PREVIEW_CONTENT_TYPE = "image/jpeg";

type PdfProcessingSource =
  | "admin-resource-retry"
  | "admin-resource-thumbnail-retry"
  | "admin-resource-preview-retry"
  | "admin-submission-approval"
  | "admin-submission-preview-retry"
  | "admin-submission-retry"
  | "admin-submission-thumbnail-retry"
  | "student-submission-preview"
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
  thumbnailBase64?: string | null;
  thumbnail_base64?: string | null;
  uploadedDocumentId?: string;
  uploaded_document_id?: string;
  warnings?: string[];
};

type PdfPreviewPage = {
  blurhash?: string | null;
  height: number;
  imageKey: string;
  imageUrl: string;
  pageNumber: number;
  width: number;
};

type PdfPreviewResponse = {
  detail?: string | null;
  error?: string | null;
  pages?: PdfPreviewPage[];
  uploadedDocumentId?: string;
  uploaded_document_id?: string;
  warnings?: string[];
};

async function saveDocumentThumbnail({
  bucketName,
  thumbnailBase64,
  uploadedDocumentId,
}: {
  bucketName: string;
  thumbnailBase64: string;
  uploadedDocumentId: string;
}) {
  try {
    const thumbnailKey = `thumbnails/${uploadedDocumentId}.jpg`;
    await uploadBufferToR2({
      bucketName,
      buffer: Buffer.from(thumbnailBase64, "base64"),
      contentType: "image/jpeg",
      fileKey: thumbnailKey,
    });

    const thumbnailUrl = getR2PublicUrl(thumbnailKey);
    if (!thumbnailUrl) return;

    await prisma.uploadedDocument.update({
      data: { thumbnailUrl },
      where: { id: uploadedDocumentId },
    });

    // Denormalized onto Resource for fast feed/list reads -- only the
    // resource's primary (first) file's thumbnail represents the resource.
    await prisma.resource.updateMany({
      data: { thumbnailUrl },
      where: {
        files: { some: { sortOrder: 0, uploadedDocumentId } },
      },
    });
  } catch (error) {
    console.error("[pdf-processing-service] thumbnail save failed", error);
  }
}

export function getPdfServiceUrl() {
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
      thumbnailUrl: true,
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
        ...(duplicate.thumbnailUrl ? { thumbnailUrl: duplicate.thumbnailUrl } : {}),
      },
      where: { id: document.id },
    }),
    ...(duplicate.thumbnailUrl
      ? [
          prisma.resource.updateMany({
            data: { thumbnailUrl: duplicate.thumbnailUrl },
            where: { files: { some: { sortOrder: 0, uploadedDocumentId: document.id } } },
          }),
        ]
      : []),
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

export function getPdfServiceSecret() {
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

export async function extractTemporaryPdfFromUrl({
  fileUrl,
  includeSummaries = false,
  includeThumbnail = false,
  source,
  uploadedDocumentId,
}: {
  fileUrl: string;
  includeSummaries?: boolean;
  includeThumbnail?: boolean;
  source: string;
  uploadedDocumentId: string;
}) {
  const secret = getPdfServiceSecret();
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    getPdfTemporaryExtractionTimeoutMs(),
  );

  try {
    const response = await fetch(`${getPdfServiceUrl()}/extract-temporary`, {
      body: JSON.stringify({
        fileUrl,
        includeSummaries,
        includeThumbnail,
        persist: false,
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

export async function convertTemporaryDocumentWithMarkItDownFromUrl({
  fileUrl,
  source,
  uploadedDocumentId,
}: {
  fileUrl: string;
  source: string;
  uploadedDocumentId: string;
}) {
  const secret = getPdfServiceSecret();
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    getPdfTemporaryExtractionTimeoutMs(),
  );

  try {
    const response = await fetch(`${getPdfServiceUrl()}/convert-markitdown`, {
      body: JSON.stringify({
        fileUrl,
        persist: false,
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

    return await readPdfServiceResponse(response);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("MarkItDown timed out while converting this document.");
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

  const thumbnailBase64 = result.thumbnailBase64 ?? result.thumbnail_base64;
  if (thumbnailBase64) {
    await saveDocumentThumbnail({
      bucketName,
      thumbnailBase64,
      uploadedDocumentId: document.id,
    });
  }

  return {
    copiedDuplicate: false,
    error: result.error ?? null,
    status: result.status ?? "FAILED",
  };
}

async function callPdfThumbnailService({
  fileUrl,
  source,
  uploadedDocumentId,
}: {
  fileUrl: string;
  source: PdfProcessingSource;
  uploadedDocumentId: string;
}) {
  const secret = getPdfServiceSecret();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), getPdfServiceTimeoutMs());

  try {
    const response = await fetch(`${getPdfServiceUrl()}/thumbnail`, {
      body: JSON.stringify({
        fileUrl,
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
          `PDF service returned ${response.status} while generating a thumbnail.`,
      );
    }

    if (!payload) {
      throw new Error("PDF service returned an empty thumbnail response.");
    }

    return payload;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("PDF service timed out while generating the thumbnail.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function callPdfPreviewService({
  fileUrl,
  source,
  uploadTargets,
  uploadedDocumentId,
}: {
  fileUrl: string;
  source: PdfProcessingSource;
  uploadTargets: {
    imageKey: string;
    imageUrl: string;
    pageNumber: number;
    uploadUrl: string;
  }[];
  uploadedDocumentId: string;
}) {
  const secret = getPdfServiceSecret();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), getPdfServiceTimeoutMs());

  try {
    const response = await fetch(`${getPdfServiceUrl()}/previews`, {
      body: JSON.stringify({
        fileUrl,
        maxPages: PDF_PREVIEW_PAGE_LIMIT,
        source,
        uploadTargets,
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
      | PdfPreviewResponse
      | null;

    if (!response.ok) {
      throw new Error(
        payload?.error ||
          payload?.detail ||
          `PDF service returned ${response.status} while generating previews.`,
      );
    }

    if (!payload) {
      throw new Error("PDF service returned an empty preview response.");
    }

    return payload;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("PDF service timed out while generating previews.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function renderUploadedDocumentPreviewPages({
  source,
  uploadedDocumentId,
}: {
  source: PdfProcessingSource;
  uploadedDocumentId: string;
}) {
  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      deletedAt: true,
      fileKey: true,
      fileName: true,
      id: true,
      mimeType: true,
      resourceFiles: { select: { id: true }, take: 1 },
      submissionFiles: { select: { id: true }, take: 1 },
    },
  });

  if (!document || document.deletedAt) {
    throw new Error("Uploaded document was not found.");
  }

  if (!isPdfDocument(document)) {
    return { pageCount: 0, skipped: true as const, status: "UNSUPPORTED" as const };
  }

  if (document.resourceFiles.length === 0 && document.submissionFiles.length === 0) {
    return { pageCount: 0, skipped: true as const, status: "NOT_RESOURCE_DOCUMENT" as const };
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
  const uploadTargets = Array.from({ length: PDF_PREVIEW_PAGE_LIMIT }, (_, index) => {
    const pageNumber = index + 1;
    const imageKey = `document-previews/${document.id}/page-${String(pageNumber).padStart(2, "0")}.jpg`;
    const imageUrl = getR2PublicUrl(imageKey);

    if (!imageUrl) {
      throw new Error("R2_PUBLIC_BASE_URL or S3_PUBLIC_BASE_URL is not configured.");
    }

    return {
      imageKey,
      imageUrl,
      pageNumber,
      uploadUrl: createPresignedR2PutUrl({
        bucketName,
        contentType: PDF_PREVIEW_CONTENT_TYPE,
        expiresInSeconds: 900,
        fileKey: imageKey,
      }),
    };
  });
  const result = await callPdfPreviewService({
    fileUrl,
    source,
    uploadTargets,
    uploadedDocumentId: document.id,
  });
  const pages = result.pages ?? [];

  if (pages.length > 0) {
    await prisma.$transaction(async (tx) => {
      await tx.uploadedDocumentPreviewPage.deleteMany({
        where: { uploadedDocumentId: document.id },
      });
      await tx.uploadedDocumentPreviewPage.createMany({
        data: pages.map((page) => ({
          blurhash: page.blurhash ?? null,
          height: page.height,
          imageKey: page.imageKey,
          imageUrl: page.imageUrl,
          pageNumber: page.pageNumber,
          uploadedDocumentId: document.id,
          width: page.width,
        })),
      });

      const firstPageUrl = pages.find((page) => page.pageNumber === 1)?.imageUrl;
      if (firstPageUrl) {
        await tx.uploadedDocument.update({
          data: { thumbnailUrl: firstPageUrl },
          where: { id: document.id },
        });
        await tx.resource.updateMany({
          data: { thumbnailUrl: firstPageUrl },
          where: { files: { some: { sortOrder: 0, uploadedDocumentId: document.id } } },
        });
      }
    });
  }

  return {
    pageCount: pages.length,
    skipped: false as const,
    status: "READY" as const,
  };
}

export async function retryUploadedDocumentThumbnail({
  source,
  uploadedDocumentId,
}: {
  source: PdfProcessingSource;
  uploadedDocumentId: string;
}) {
  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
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

  if (!isPdfDocument(document)) {
    throw new Error("Thumbnails can only be generated for PDF documents.");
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
  const result = await callPdfThumbnailService({
    fileUrl,
    source,
    uploadedDocumentId: document.id,
  });
  const thumbnailBase64 = result.thumbnailBase64 ?? result.thumbnail_base64;

  if (!thumbnailBase64) {
    throw new Error("PDF service did not return a thumbnail for this document.");
  }

  await saveDocumentThumbnail({
    bucketName,
    thumbnailBase64,
    uploadedDocumentId: document.id,
  });

  return {
    status: "READY" as const,
  };
}
