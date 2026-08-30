import { Client } from "@upstash/qstash";

import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

type DocumentProcessingJobSource =
  | "admin-resource-retry"
  | "admin-resource-preview-retry"
  | "admin-submission-approval"
  | "admin-submission-preview-retry"
  | "admin-submission-retry"
  | "student-submission-preview"
  | "student-submission-upload";

type EnqueueDocumentProcessingJobResult =
  | {
      messageId: string;
      queued: true;
    }
  | {
      reason: string;
      queued: false;
    };

function getAppBaseUrl() {
  const explicitUrl = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  const vercelUrl = process.env.VERCEL_URL;
  const baseUrl = explicitUrl || (vercelUrl ? `https://${vercelUrl}` : null);

  return baseUrl?.replace(/\/+$/, "") ?? null;
}

function getQstashClient() {
  const token = process.env.QSTASH_TOKEN;

  if (!token) {
    return null;
  }

  return new Client({
    baseUrl: process.env.QSTASH_URL,
    token,
  });
}

function validateQstashCallbackUrl(baseUrl: string) {
  try {
    const url = new URL(baseUrl);
    const blockedHosts = new Set(["127.0.0.1", "::1", "localhost"]);

    if (blockedHosts.has(url.hostname)) {
      return "APP_BASE_URL must be a public URL for QStash delivery.";
    }

    if (url.protocol !== "https:") {
      return "APP_BASE_URL must use HTTPS for QStash delivery.";
    }

    return null;
  } catch {
    return "APP_BASE_URL is not a valid URL.";
  }
}

function getDeduplicationId(
  uploadedDocumentId: string,
  source: DocumentProcessingJobSource,
) {
  if (source.endsWith("-retry")) {
    return undefined;
  }

  return `uploaded-document-processing-${source}-${uploadedDocumentId}`;
}

function getMessageId(result: { messageId?: unknown }) {
  return typeof result.messageId === "string"
    ? result.messageId
    : null;
}

function getPdfServiceQueueParallelism() {
  const parsed = Number.parseInt(process.env.PDF_SERVICE_QUEUE_PARALLELISM ?? "", 10);

  if (!Number.isFinite(parsed)) {
    return 1;
  }

  return Math.min(Math.max(parsed, 1), 5);
}

export async function enqueueUploadedDocumentProcessing(
  uploadedDocumentId: string,
  source: DocumentProcessingJobSource,
  options: { force?: boolean } = {},
): Promise<EnqueueDocumentProcessingJobResult> {
  const client = getQstashClient();
  const baseUrl = getAppBaseUrl();

  if (!client || !baseUrl) {
    return {
      queued: false,
      reason: "QStash is not configured.",
    };
  }

  const callbackUrlError = validateQstashCallbackUrl(baseUrl);

  if (callbackUrlError) {
    return {
      queued: false,
      reason: callbackUrlError,
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (process.env.INTERNAL_JOB_SECRET) {
    headers["X-Internal-Job-Secret"] = process.env.INTERNAL_JOB_SECRET;
  }
  const deliveryUrl = `${baseUrl}/api/qstash/document-processing`;
  const failureCallbackUrl = `${baseUrl}/api/qstash/document-processing/failure`;
  const deduplicationId = getDeduplicationId(uploadedDocumentId, source);
  const pdfServiceParallelism = getPdfServiceQueueParallelism();

  const result = await client
    .publishJSON({
      body: {
        force: Boolean(options.force),
        source,
        uploadedDocumentId,
      },
      ...(deduplicationId ? { deduplicationId } : {}),
      failureCallback: failureCallbackUrl,
      // Keep processing and embeddings on one shared budget so live uploads
      // queue behind PDF capacity instead of stampeding the service.
      flowControl: { key: "pdf-service", parallelism: pdfServiceParallelism },
      headers,
      label: "uploaded-document-processing",
      redact: {
        header: ["X-Internal-Job-Secret"],
      },
      retries: 3,
      timeout: 300,
      url: deliveryUrl,
    })
    .catch((error) => {
      const message =
        error instanceof Error
          ? error.message
          : "QStash could not queue document processing.";

      return {
        error: message,
      };
    });

  if ("error" in result) {
    console.error("[qstash-document-processing] publish failed", {
      error: result.error,
      source,
      uploadedDocumentId,
      url: deliveryUrl,
    });

    return {
      queued: false,
      reason: result.error,
    };
  }

  const messageId = getMessageId(result);

  console.info("[qstash-document-processing] published", {
    failureCallbackUrl,
    messageId: messageId ?? "unknown",
    source,
    uploadedDocumentId,
    url: deliveryUrl,
  });

  await prisma.uploadedDocument.update({
    data: {
      processingError: messageId
        ? `Queued in QStash. Message ID: ${messageId}`
        : "Queued in QStash.",
      processingStatus: UploadedDocumentProcessingStatus.PENDING,
    },
    where: { id: uploadedDocumentId },
  });

  return {
    messageId: messageId ?? "queued",
    queued: true,
  };
}

export async function enqueueUploadedDocumentEmbeddings(
  uploadedDocumentId: string,
): Promise<{ queued: boolean; error?: string }> {
  const client = getQstashClient();
  const baseUrl = getAppBaseUrl();

  if (!client || !baseUrl) return { queued: false, error: "QStash not configured" };

  const deliveryUrl = `${baseUrl}/api/qstash/document-embeddings`;
  const pdfServiceParallelism = getPdfServiceQueueParallelism();
  const result = await client
    .publishJSON({
      body: { uploadedDocumentId },
      // Shares a flow-control budget with document-processing above.
      flowControl: { key: "pdf-service", parallelism: pdfServiceParallelism },
      label: "document-embeddings",
      retries: 3,
      timeout: 300,
      url: deliveryUrl,
    })
    .catch((error) => ({ error: error instanceof Error ? error.message : "QStash error" }));

  if ("error" in result) {
    return { queued: false, error: result.error as string };
  }

  return { queued: true };
}

export async function enqueueUploadedDocumentPreviews(
  uploadedDocumentId: string,
  source: DocumentProcessingJobSource = "student-submission-preview",
): Promise<EnqueueDocumentProcessingJobResult> {
  const client = getQstashClient();
  const baseUrl = getAppBaseUrl();

  if (!client || !baseUrl) {
    return {
      queued: false,
      reason: "QStash is not configured.",
    };
  }

  const callbackUrlError = validateQstashCallbackUrl(baseUrl);

  if (callbackUrlError) {
    return {
      queued: false,
      reason: callbackUrlError,
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (process.env.INTERNAL_JOB_SECRET) {
    headers["X-Internal-Job-Secret"] = process.env.INTERNAL_JOB_SECRET;
  }

  const deliveryUrl = `${baseUrl}/api/qstash/document-previews`;
  const deduplicationId = source.endsWith("-retry")
    ? undefined
    : `uploaded-document-previews-${uploadedDocumentId}`;
  const result = await client
    .publishJSON({
      body: {
        source,
        uploadedDocumentId,
      },
      ...(deduplicationId ? { deduplicationId } : {}),
      flowControl: { key: "pdf-preview-service", parallelism: getPdfServiceQueueParallelism() },
      headers,
      label: "uploaded-document-previews",
      redact: {
        header: ["X-Internal-Job-Secret"],
      },
      retries: 3,
      timeout: 120,
      url: deliveryUrl,
    })
    .catch((error) => {
      const message =
        error instanceof Error
          ? error.message
          : "QStash could not queue document previews.";

      return {
        error: message,
      };
    });

  if ("error" in result) {
    console.error("[qstash-document-previews] publish failed", {
      error: result.error,
      source,
      uploadedDocumentId,
      url: deliveryUrl,
    });

    return {
      queued: false,
      reason: result.error,
    };
  }

  const messageId = getMessageId(result);

  console.info("[qstash-document-previews] published", {
    messageId: messageId ?? "unknown",
    source,
    uploadedDocumentId,
    url: deliveryUrl,
  });

  return {
    messageId: messageId ?? "queued",
    queued: true,
  };
}
