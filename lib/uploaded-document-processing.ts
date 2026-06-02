import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { join } from "path";
import { pathToFileURL } from "url";
import {
  UploadedDocumentProcessingStatus,
  type UploadedDocument,
} from "@/app/generated/prisma/client";

import prisma from "@/lib/prisma";
import { getR2BucketName } from "@/lib/r2-presigned-upload";

const MAX_CHUNK_CHARS = 4_000;
const CHUNK_OVERLAP_CHARS = 400;

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required for document processing.`);
  }

  return value;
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

function normalizeExtractedText(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function estimateTokenCount(text: string) {
  return Math.max(1, Math.ceil(text.length / 4));
}

function getSupportedDocumentType(document: UploadedDocument) {
  const mimeType = document.mimeType?.toLowerCase() ?? "";
  const fileName = document.fileName.toLowerCase();

  if (mimeType.includes("pdf") || fileName.endsWith(".pdf")) {
    return "pdf";
  }

  if (
    mimeType.startsWith("text/") ||
    mimeType.includes("plain") ||
    fileName.endsWith(".txt")
  ) {
    return "text";
  }

  return null;
}

async function getUploadedDocumentBytes(fileKey: string) {
  const bucketName = getR2BucketName();

  if (!bucketName) {
    throw new Error("R2_BUCKET_NAME or S3_BUCKET_NAME is not configured.");
  }

  const object = await getS3Client().send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
    }),
  );

  if (!object.Body) {
    throw new Error("Uploaded file could not be read from storage.");
  }

  const bytes = await object.Body.transformToByteArray();

  return Buffer.from(bytes);
}

async function extractPdfPages(fileBuffer: Buffer) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(
    join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"),
  ).href;
  const documentTask = pdfjs.getDocument({
    data: new Uint8Array(fileBuffer),
  });
  const pdf = await documentTask.promise;
  const pages: Array<{ pageNumber: number; text: string }> = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean)
      .join(" ");

    pages.push({
      pageNumber,
      text: normalizeExtractedText(text),
    });
  }

  await pdf.destroy();

  return pages.filter((page) => page.text);
}

function extractTextFile(fileBuffer: Buffer) {
  return normalizeExtractedText(fileBuffer.toString("utf8"));
}

function chunkPages(pages: Array<{ pageNumber: number; text: string }>) {
  const chunks: Array<{
    pageEnd: number | null;
    pageStart: number | null;
    text: string;
  }> = [];
  let currentText = "";
  let pageStart: number | null = null;
  let pageEnd: number | null = null;

  for (const page of pages) {
    if (!currentText) {
      pageStart = page.pageNumber;
    }

    const nextText = currentText ? `${currentText}\n\n${page.text}` : page.text;

    if (nextText.length <= MAX_CHUNK_CHARS) {
      currentText = nextText;
      pageEnd = page.pageNumber;
      continue;
    }

    if (currentText) {
      chunks.push({ pageEnd, pageStart, text: currentText });
    }

    currentText = page.text;
    pageStart = page.pageNumber;
    pageEnd = page.pageNumber;
  }

  if (currentText) {
    chunks.push({ pageEnd, pageStart, text: currentText });
  }

  return chunks;
}

function chunkText(text: string) {
  const chunks: Array<{
    pageEnd: number | null;
    pageStart: number | null;
    text: string;
  }> = [];
  let index = 0;

  while (index < text.length) {
    const end = Math.min(index + MAX_CHUNK_CHARS, text.length);
    const slice = text.slice(index, end).trim();

    if (slice) {
      chunks.push({
        pageEnd: null,
        pageStart: null,
        text: slice,
      });
    }

    if (end >= text.length) {
      break;
    }

    index = Math.max(end - CHUNK_OVERLAP_CHARS, index + 1);
  }

  return chunks;
}

async function copyChunksFromProcessedDuplicate(document: UploadedDocument) {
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

export async function processUploadedDocument(uploadedDocumentId: string) {
  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
  });

  if (!document || document.deletedAt) {
    return;
  }

  await prisma.uploadedDocument.update({
    data: {
      processingError: null,
      processingStatus: UploadedDocumentProcessingStatus.PENDING,
    },
    where: { id: document.id },
  });

  try {
    console.info("[uploaded-document-processing] started", {
      fileName: document.fileName,
      mimeType: document.mimeType,
      uploadedDocumentId: document.id,
    });

    const copiedDuplicate = await copyChunksFromProcessedDuplicate(document);

    if (copiedDuplicate) {
      console.info("[uploaded-document-processing] copied duplicate chunks", {
        uploadedDocumentId: document.id,
      });
      return;
    }

    const documentType = getSupportedDocumentType(document);

    if (!documentType) {
      await prisma.uploadedDocument.update({
        data: {
          processedAt: new Date(),
          processingError: "This file type is not supported for AI processing yet.",
          processingStatus: UploadedDocumentProcessingStatus.UNSUPPORTED,
        },
        where: { id: document.id },
      });
      console.info("[uploaded-document-processing] unsupported file type", {
        fileName: document.fileName,
        mimeType: document.mimeType,
        uploadedDocumentId: document.id,
      });
      return;
    }

    const fileBuffer = await getUploadedDocumentBytes(document.fileKey);
    const chunks =
      documentType === "pdf"
        ? chunkPages(await extractPdfPages(fileBuffer))
        : chunkText(extractTextFile(fileBuffer));

    if (chunks.length === 0) {
      throw new Error("No readable text could be extracted from this file.");
    }

    await prisma.$transaction([
      prisma.uploadedDocumentChunk.deleteMany({
        where: { uploadedDocumentId: document.id },
      }),
      prisma.uploadedDocumentChunk.createMany({
        data: chunks.map((chunk, index) => ({
          chunkIndex: index,
          metadata: { source: documentType },
          pageEnd: chunk.pageEnd,
          pageStart: chunk.pageStart,
          text: chunk.text,
          tokenCount: estimateTokenCount(chunk.text),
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
    console.info("[uploaded-document-processing] ready", {
      chunkCount: chunks.length,
      documentType,
      uploadedDocumentId: document.id,
    });
  } catch (error) {
    console.error("[uploaded-document-processing] failed", {
      error: error instanceof Error ? error.message : "Document processing failed.",
      uploadedDocumentId: document.id,
    });

    await prisma.uploadedDocument.update({
      data: {
        processedAt: new Date(),
        processingError:
          error instanceof Error ? error.message : "Document processing failed.",
        processingStatus: UploadedDocumentProcessingStatus.FAILED,
      },
      where: { id: document.id },
    });
  }
}
