import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { extractTemporaryPdfFromUrl } from "@/lib/pdf-processing-service";
import {
  createPresignedR2DeleteUrl,
  createPresignedR2GetUrl,
  getR2BucketName,
} from "@/lib/r2-presigned-upload";
import { createTemporarySageSession } from "@/lib/sage-temporary-sessions";
import { checkSageFeatureAccess } from "@/lib/student-tool-access";
import { saveTemporaryPdfContext } from "@/lib/temporary-pdf-cache";

export const runtime = "nodejs";
export const maxDuration = 90;

function getErrorStatus(message: string) {
  const lower = message.toLowerCase();

  if (lower.includes("larger than") || lower.includes("too large")) return 413;
  if (lower.includes("only pdf") || lower.includes("must be a pdf")) return 415;
  if (lower.includes("timed out")) return 504;

  return 500;
}

async function deleteTemporaryUpload(bucketName: string, fileKey: string) {
  try {
    const deleteUrl = createPresignedR2DeleteUrl({ bucketName, fileKey });
    await fetch(deleteUrl, { method: "DELETE" });
  } catch (error) {
    console.error("[mobile-sage-temporary-process] failed to delete temporary upload", error);
  }
}

/** Extracts and chunks an ad-hoc PDF already uploaded via /temporary/presign,
 * returning a sessionId for /temporary/messages -- mirrors the website's
 * /api/student/tools/pdf-temporary-extraction route. */
export async function POST(request: Request) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:mobile-sage-temporary-process:${user.id}`,
    limit: 10,
    message: "Too many PDF extraction requests. Try again shortly.",
    windowSeconds: 60 * 60,
  });

  if (limited) return limited;

  const featureAccess = await checkSageFeatureAccess({ feature: "document", user });
  if (!featureAccess.allowed) {
    return NextResponse.json({ error: featureAccess.error }, { status: 403 });
  }

  const payload = (await request.json().catch(() => null)) as {
    fileKey?: unknown;
    source?: unknown;
  } | null;
  const fileKey = typeof payload?.fileKey === "string" ? payload.fileKey : "";
  const source = typeof payload?.source === "string" ? payload.source.trim() : "mobile-sage-upload";

  if (!fileKey.startsWith(`temporary-pdf-uploads/${user.id}/`)) {
    return NextResponse.json({ error: "A prepared PDF upload is required." }, { status: 400 });
  }

  const bucketName = getR2BucketName();

  if (!bucketName) {
    return NextResponse.json(
      { error: "R2_BUCKET_NAME or S3_BUCKET_NAME is not configured." },
      { status: 500 },
    );
  }

  try {
    const fileUrl = createPresignedR2GetUrl({ bucketName, fileKey });
    const result = await extractTemporaryPdfFromUrl({
      fileUrl,
      source: source || "mobile-sage-upload",
      uploadedDocumentId: randomUUID(),
    });

    const sessionId = await saveTemporaryPdfContext(
      result.chunks || [],
      result.sections || [],
      result.summaries || [],
    );
    const persistedSession = await createTemporarySageSession({
      fileName: decodeURIComponent(fileKey.split("/").pop() || "Uploaded PDF"),
      pageCount: result.pageCount ?? null,
      temporaryContextId: sessionId,
      userId: user.id,
    });

    return NextResponse.json({
      sessionId,
      persistedSessionId: persistedSession.id,
      pageCount: result.pageCount,
      status: result.status,
      warnings: result.warnings,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Temporary PDF extraction failed.";

    return NextResponse.json({ error: message }, { status: getErrorStatus(message) });
  } finally {
    await deleteTemporaryUpload(bucketName, fileKey);
  }
}
