import { Client } from "@upstash/qstash";

import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

type DocumentProcessingJobSource =
  | "admin-resource-retry"
  | "admin-submission-approval"
  | "admin-submission-retry";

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

  return new Client({ token });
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
  const baseId = `uploaded-document-processing-${source}-${uploadedDocumentId}`;

  if (source.endsWith("-retry")) {
    return `${baseId}-${Date.now()}`;
  }

  return baseId;
}

export async function enqueueUploadedDocumentProcessing(
  uploadedDocumentId: string,
  source: DocumentProcessingJobSource,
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

  const result = await client
    .publishJSON({
      body: {
        source,
        uploadedDocumentId,
      },
      deduplicationId: getDeduplicationId(uploadedDocumentId, source),
      headers,
      label: "uploaded-document-processing",
      redact: {
        header: ["X-Internal-Job-Secret"],
      },
      retries: 3,
      timeout: 300,
      url: `${baseUrl}/api/internal/document-processing`,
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
    return {
      queued: false,
      reason: result.error,
    };
  }

  await prisma.uploadedDocument.update({
    data: {
      processingError: null,
      processingStatus: UploadedDocumentProcessingStatus.PENDING,
    },
    where: { id: uploadedDocumentId },
  });

  return {
    messageId: result.messageId,
    queued: true,
  };
}
