import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import { UserRole, UserStatus } from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { extractTemporaryPdfWithPdfService } from "@/lib/pdf-processing-service";
import { saveTemporaryPdfContext } from "@/lib/temporary-pdf-cache";

export const runtime = "nodejs";
export const maxDuration = 90;

const MAX_TEMPORARY_PDF_BYTES = 20 * 1024 * 1024;

function getErrorStatus(message: string) {
  const lower = message.toLowerCase();

  if (lower.includes("larger than") || lower.includes("too large")) {
    return 413;
  }

  if (lower.includes("only pdf") || lower.includes("must be a pdf")) {
    return 415;
  }

  if (lower.includes("timed out")) {
    return 504;
  }

  return 500;
}

function isPdfFile(file: File) {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  return type === "application/pdf" || name.endsWith(".pdf");
}

export async function POST(request: Request) {
  const user = await getCurrentDbUser();

  if (!user || user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
    return NextResponse.json({ error: "Account is not active." }, { status: 403 });
  }

  const rateLimitResponse = await checkApiRateLimit({
    key: `studora:ratelimit:temporary-pdf-extraction:${user.id}`,
    limit: 10,
    message: "Too many PDF extraction requests. Try again shortly.",
    windowSeconds: 60 * 60,
  });

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  const source =
    typeof formData?.get("source") === "string"
      ? String(formData.get("source")).trim()
      : "student-tool-upload";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "A PDF file is required." }, { status: 400 });
  }

  if (file.size <= 0) {
    return NextResponse.json({ error: "Uploaded PDF is empty." }, { status: 400 });
  }

  if (file.size > MAX_TEMPORARY_PDF_BYTES) {
    return NextResponse.json(
      { error: "Upload a PDF smaller than 20 MB." },
      { status: 413 },
    );
  }

  if (!isPdfFile(file)) {
    return NextResponse.json(
      { error: "Only PDF uploads are supported right now." },
      { status: 415 },
    );
  }

  try {
    const result = await extractTemporaryPdfWithPdfService({
      file,
      source: source || "student-tool-upload",
      uploadedDocumentId: randomUUID(),
    });

    const sessionId = await saveTemporaryPdfContext(
      result.chunks || [],
      result.sections || [],
      result.summaries || []
    );

    return NextResponse.json({
      sessionId,
      chunks: result.chunks || [],
      pageCount: result.pageCount,
      status: result.status,
      warnings: result.warnings,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Temporary PDF extraction failed.";

    return NextResponse.json(
      { error: message },
      { status: getErrorStatus(message) },
    );
  }
}
