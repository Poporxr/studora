import { NextRequest, NextResponse } from "next/server";

import {
  UploadedDocumentProcessingStatus,
  UserRole,
  UserStatus,
} from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

function getWarnings(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [];
  }

  const pdfProcessing = (metadata as Record<string, unknown>).pdfProcessing;
  if (!pdfProcessing || typeof pdfProcessing !== "object" || Array.isArray(pdfProcessing)) {
    return [];
  }

  const warnings = (pdfProcessing as Record<string, unknown>).warnings;
  return Array.isArray(warnings)
    ? warnings.filter((item): item is string => typeof item === "string")
    : [];
}

export async function GET(request: NextRequest) {
  const user = await getCurrentDbUser();

  if (!user || user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
    return NextResponse.json({ error: "Account is not active." }, { status: 403 });
  }

  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json(
      { error: "Query parameter 'id' is required." },
      { status: 400 },
    );
  }

  const document = await prisma.uploadedDocument.findFirst({
    where: {
      id,
      ownerId: user.id,
      deletedAt: null,
    },
    select: {
      id: true,
      processingStatus: true,
      processingError: true,
      metadata: true,
      _count: {
        select: {
          chunks: true,
        },
      },
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: {
          text: true,
        },
      },
    },
  });

  if (!document) {
    return NextResponse.json(
      { error: "Uploaded document not found." },
      { status: 404 },
    );
  }

  const isReady =
    document.processingStatus === UploadedDocumentProcessingStatus.READY ||
    document.processingStatus === UploadedDocumentProcessingStatus.READY_WITH_WARNINGS ||
    document.processingStatus === UploadedDocumentProcessingStatus.LOW_CONFIDENCE_EXTRACTION;

  const status = isReady
    ? "ready"
    : document.processingStatus === UploadedDocumentProcessingStatus.FAILED
      ? "failed"
      : "processing";

  const warnings = getWarnings(document.metadata);
  const text = isReady ? document.chunks.map((c) => c.text).join("\n\n") : "";

  // Page count estimation or retrieval from metadata
  let pageCount = null;
  if (document.metadata && typeof document.metadata === "object") {
    const metaObj = document.metadata as Record<string, any>;
    if (typeof metaObj.pageCount === "number") {
      pageCount = metaObj.pageCount;
    } else if (typeof metaObj.pdfProcessing === "object" && metaObj.pdfProcessing !== null) {
      const pdfProc = metaObj.pdfProcessing as Record<string, any>;
      if (typeof pdfProc.pageCount === "number") {
        pageCount = pdfProc.pageCount;
      }
    }
  }

  return NextResponse.json(
    {
      uploadedDocumentId: document.id,
      status,
      error: document.processingError ?? null,
      pageCount,
      warnings,
      text,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
