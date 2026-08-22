import { Prisma, SubmissionStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

const MAX_DESCRIPTION_LENGTH = 300;

function asRecord(
  value: Prisma.JsonValue | null | undefined,
): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : {};
}

function cleanDescription(value: string) {
  const cleaned = value
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_DESCRIPTION_LENGTH);

  if (cleaned.length < MAX_DESCRIPTION_LENGTH) {
    return cleaned;
  }

  return cleaned.replace(/\s+\S*$/, "").trim();
}

function buildDescription(input: {
  chunks: Array<{ contentPreview: string | null; text: string }>;
  summaries: Array<{ summary: string }>;
}) {
  const summary = input.summaries.find(
    (item) => item.summary.trim().length > 0,
  )?.summary;
  const chunkPreview = input.chunks.find((chunk) =>
    (chunk.contentPreview ?? chunk.text).trim().length > 0,
  );
  const source = summary ?? chunkPreview?.contentPreview ?? chunkPreview?.text ?? "";

  return cleanDescription(source);
}

export async function suggestResourceDescriptionForUploadedDocument(
  uploadedDocumentId: string,
) {
  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: { contentPreview: true, text: true },
        take: 3,
      },
      id: true,
      metadata: true,
      summaries: {
        orderBy: [{ kind: "asc" }, { createdAt: "asc" }],
        select: { summary: true },
        take: 2,
      },
    },
  });

  if (!document || (document.chunks.length === 0 && document.summaries.length === 0)) {
    return null;
  }

  const description = buildDescription(document);

  if (!description) {
    return null;
  }

  const suggestion = {
    description,
    generatedAt: new Date().toISOString(),
    model: "extractive-summary",
    source: "processed-document",
  };

  await prisma.$transaction([
    prisma.uploadedDocument.update({
      where: { id: uploadedDocumentId },
      data: {
        metadata: {
          ...asRecord(document.metadata),
          resourceDescriptionSuggestion: suggestion,
        },
      },
    }),
    prisma.resourceSubmission.updateMany({
      where: {
        deletedAt: null,
        files: { some: { uploadedDocumentId } },
        OR: [{ description: null }, { description: "" }],
        status: {
          in: [
            SubmissionStatus.SUBMITTED,
            SubmissionStatus.UNDER_REVIEW,
            SubmissionStatus.CHANGES_REQUESTED,
          ],
        },
      },
      data: { description },
    }),
  ]);

  return suggestion;
}
