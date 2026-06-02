import { Receiver } from "@upstash/qstash";
import { NextRequest, NextResponse } from "next/server";

import { processUploadedDocument } from "@/lib/uploaded-document-processing";

export const runtime = "nodejs";
export const maxDuration = 300;

type DocumentProcessingJobBody = {
  source?: string;
  uploadedDocumentId?: string;
};

function getReceiver() {
  return new Receiver({
    currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
    nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY,
  });
}

async function verifyQstashRequest(request: NextRequest, rawBody: string) {
  const signature = request.headers.get("upstash-signature");

  if (!signature) {
    return false;
  }

  try {
    return await getReceiver().verify({
      body: rawBody,
      clockTolerance: 300,
      signature,
      upstashRegion: request.headers.get("upstash-region") ?? undefined,
    });
  } catch {
    return false;
  }
}

function verifyInternalSecret(request: NextRequest) {
  const expectedSecret = process.env.INTERNAL_JOB_SECRET;

  if (!expectedSecret) {
    return true;
  }

  return request.headers.get("x-internal-job-secret") === expectedSecret;
}

function parseBody(rawBody: string): DocumentProcessingJobBody | null {
  try {
    const body = JSON.parse(rawBody);

    if (!body || typeof body !== "object") {
      return null;
    }

    return body as DocumentProcessingJobBody;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const isValidQstashRequest = await verifyQstashRequest(request, rawBody);

  if (!isValidQstashRequest || !verifyInternalSecret(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = parseBody(rawBody);
  const uploadedDocumentId = body?.uploadedDocumentId;

  if (!uploadedDocumentId || typeof uploadedDocumentId !== "string") {
    return NextResponse.json(
      { error: "uploadedDocumentId is required." },
      { status: 400 },
    );
  }

  await processUploadedDocument(uploadedDocumentId);

  return NextResponse.json({
    processed: true,
    uploadedDocumentId,
  });
}
