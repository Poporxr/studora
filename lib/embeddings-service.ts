import { embedTexts, EMBEDDING_MODEL } from "@/lib/pdf-service-embeddings";
import prisma from "@/lib/prisma";
import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";

const EMBEDDING_VERSION = "1";

export async function processDocumentEmbeddings(uploadedDocumentId: string) {
  // 1. Fetch chunks without embeddings for this document
  const chunks = (await prisma.$queryRaw`
    SELECT id, "chunkHash", text
    FROM "UploadedDocumentChunk"
    WHERE "uploadedDocumentId" = ${uploadedDocumentId}::uuid
      AND embedding IS NULL
    ORDER BY "chunkIndex" ASC
  `) as Array<{ id: string; chunkHash: string | null; text: string }>;

  if (chunks.length === 0) {
    await markEmbeddingsComplete(uploadedDocumentId);
    return;
  }

  const chunksToEmbed: Array<{ id: string; text: string }> = [];

  // 2. Deduplicate using chunkHash
  for (const chunk of chunks) {
    if (chunk.chunkHash) {
      const existing = (await prisma.$queryRaw`
        SELECT embedding::text
        FROM "UploadedDocumentChunk"
        WHERE "chunkHash" = ${chunk.chunkHash}
          AND embedding IS NOT NULL
          AND "embeddingModel" = ${EMBEDDING_MODEL}
        LIMIT 1
      `) as Array<{ embedding: string }>;

      if (existing.length > 0) {
        await prisma.$executeRaw`
          UPDATE "UploadedDocumentChunk"
          SET embedding = ${existing[0].embedding}::vector,
              "embeddingModel" = ${EMBEDDING_MODEL},
              "embeddingVersion" = ${EMBEDDING_VERSION}
          WHERE id = ${chunk.id}::uuid
        `;
        continue;
      }
    }
    chunksToEmbed.push(chunk);
  }

  if (chunksToEmbed.length === 0) {
    await markEmbeddingsComplete(uploadedDocumentId);
    return;
  }

  // 3. Generate new embeddings via the self-hosted pdf-service model
  // (embedTexts paces its own batches against the model's single instance)
  const embeddings = await embedTexts(chunksToEmbed.map((chunk) => chunk.text));

  // 4. Update the database
  for (let i = 0; i < chunksToEmbed.length; i++) {
    const chunk = chunksToEmbed[i];
    const vectorString = JSON.stringify(embeddings[i]);

    await prisma.$executeRaw`
      UPDATE "UploadedDocumentChunk"
      SET embedding = ${vectorString}::vector,
          "embeddingModel" = ${EMBEDDING_MODEL},
          "embeddingVersion" = ${EMBEDDING_VERSION}
      WHERE id = ${chunk.id}::uuid
    `;
  }

  await markEmbeddingsComplete(uploadedDocumentId);
}

async function markEmbeddingsComplete(uploadedDocumentId: string) {
  const remaining = (await prisma.$queryRaw`
    SELECT COUNT(*)::int AS count
    FROM "UploadedDocumentChunk"
    WHERE "uploadedDocumentId" = ${uploadedDocumentId}::uuid
      AND embedding IS NULL
  `) as Array<{ count: number }>;

  if ((remaining[0]?.count ?? 0) === 0) {
    const document = await prisma.uploadedDocument.findUnique({
      where: { id: uploadedDocumentId },
      select: { metadata: true, processingError: true, processingStatus: true },
    });
    const warnings = getPdfProcessingWarnings(document?.metadata);
    const hadEmbeddingFailure =
      document?.processingError?.toLowerCase().includes("embedding service") ||
      document?.processingError?.toLowerCase().includes("embedding") ||
      document?.processingError?.toLowerCase().includes("timed out");

    await prisma.uploadedDocument.update({
      where: { id: uploadedDocumentId },
      data: {
        processingError: hadEmbeddingFailure ? null : document?.processingError,
        processingStatus:
          warnings.length > 0
            ? UploadedDocumentProcessingStatus.READY_WITH_WARNINGS
            : UploadedDocumentProcessingStatus.READY,
      },
    });
  }
}

function getPdfProcessingWarnings(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [];
  }

  const pdfProcessing = (metadata as Record<string, unknown>).pdfProcessing;
  if (!pdfProcessing || typeof pdfProcessing !== "object" || Array.isArray(pdfProcessing)) {
    return [];
  }

  const warnings = (pdfProcessing as Record<string, unknown>).warnings;
  return Array.isArray(warnings) ? warnings.filter((item): item is string => typeof item === "string") : [];
}
