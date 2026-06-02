import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { NextResponse } from "next/server";

import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 60;

type QstashFailureCallbackBody = {
  body?: string;
  maxRetries?: number;
  retried?: number;
  sourceBody?: string;
  sourceMessageId?: string;
  status?: number;
};

type SourceBody = {
  uploadedDocumentId?: string;
};

function decodeBase64Json<T>(value: string | undefined) {
  if (!value) return null;

  try {
    return JSON.parse(Buffer.from(value, "base64").toString("utf8")) as T;
  } catch {
    return null;
  }
}

async function handler(request: Request) {
  const payload = (await request.json().catch(() => null)) as
    | QstashFailureCallbackBody
    | null;
  const sourceBody = decodeBase64Json<SourceBody>(payload?.sourceBody);
  const uploadedDocumentId = sourceBody?.uploadedDocumentId;
  const responseBody = payload?.body
    ? Buffer.from(payload.body, "base64").toString("utf8")
    : null;
  const message = [
    "QStash delivery failed after retries.",
    payload?.status ? `Status: ${payload.status}.` : null,
    responseBody ? `Response: ${responseBody.slice(0, 500)}` : null,
  ]
    .filter(Boolean)
    .join(" ");

  console.error("[qstash-document-processing] failure callback", {
    maxRetries: payload?.maxRetries,
    retried: payload?.retried,
    sourceMessageId: payload?.sourceMessageId,
    status: payload?.status,
    uploadedDocumentId,
  });

  if (uploadedDocumentId) {
    await prisma.uploadedDocument.update({
      data: {
        processedAt: new Date(),
        processingError: message,
        processingStatus: UploadedDocumentProcessingStatus.FAILED,
      },
      where: { id: uploadedDocumentId },
    });
  }

  return NextResponse.json({
    handled: true,
    uploadedDocumentId: uploadedDocumentId ?? null,
  });
}

export const POST = verifySignatureAppRouter(handler, {
  clockTolerance: 300,
});
