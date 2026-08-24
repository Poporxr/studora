import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { NextResponse } from "next/server";

import { renderUploadedDocumentPreviewPages } from "@/lib/pdf-processing-service";

export const runtime = "nodejs";
export const maxDuration = 180;

type DocumentPreviewJobBody = {
  source?: string;
  uploadedDocumentId?: string;
};

async function parseJobBody(request: Request) {
  const body = (await request.json().catch(() => null)) as DocumentPreviewJobBody | null;

  if (!body || typeof body.uploadedDocumentId !== "string") {
    return null;
  }

  return {
    source: typeof body.source === "string" ? body.source : "unknown",
    uploadedDocumentId: body.uploadedDocumentId,
  };
}

async function handler(request: Request) {
  const body = await parseJobBody(request);

  if (!body) {
    return NextResponse.json(
      { error: "uploadedDocumentId is required." },
      { status: 400 },
    );
  }

  try {
    const result = await renderUploadedDocumentPreviewPages({
      source: body.source,
      uploadedDocumentId: body.uploadedDocumentId,
    });

    console.info("[qstash-document-previews] finished", {
      pageCount: result.pageCount,
      skipped: result.skipped,
      status: result.status,
      uploadedDocumentId: body.uploadedDocumentId,
    });

    return NextResponse.json({
      ...result,
      uploadedDocumentId: body.uploadedDocumentId,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Document preview generation failed.";

    console.error("[qstash-document-previews] failed", {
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
