import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { NextResponse } from "next/server";

import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import { processDocumentEmbeddings } from "@/lib/embeddings-service";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 300;

type DocumentEmbeddingsJobBody = {
  uploadedDocumentId?: string;
};

type ParsedDocumentEmbeddingsJobBody = {
  uploadedDocumentId: string;
};

async function parseJobBody(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | DocumentEmbeddingsJobBody
    | null;

  if (!body || typeof body.uploadedDocumentId !== "string") {
    return null;
  }

  return body as ParsedDocumentEmbeddingsJobBody;
}

async function handler(request: Request) {
  const body = await parseJobBody(request);

  if (!body) {
    return NextResponse.json(
      { error: "uploadedDocumentId is required." },
      { status: 400 },
    );
  }

  console.info("[qstash-document-embeddings] received", {
    uploadedDocumentId: body.uploadedDocumentId,
  });

  try {
    await processDocumentEmbeddings(body.uploadedDocumentId);

    console.info("[qstash-document-embeddings] finished", {
      uploadedDocumentId: body.uploadedDocumentId,
    });

    return NextResponse.json({
      success: true,
      uploadedDocumentId: body.uploadedDocumentId,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Document embeddings failed.";

    await prisma.uploadedDocument.update({
      data: {
        processingError: message,
        processingStatus: UploadedDocumentProcessingStatus.READY_WITH_WARNINGS,
      },
      where: { id: body.uploadedDocumentId },
    });

    console.error("[qstash-document-embeddings] failed", {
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
