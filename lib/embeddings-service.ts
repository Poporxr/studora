import { embedTexts, EMBEDDING_MODEL } from "@/lib/pdf-service-embeddings";
import prisma from "@/lib/prisma";

const EMBEDDING_VERSION = "1";
const BATCH_SIZE = 100;

export async function processDocumentEmbeddings(uploadedDocumentId: string) {
  // 1. Fetch chunks without embeddings for this document
  const chunks = (await prisma.$queryRaw`
    SELECT id, "chunkHash", text
    FROM "UploadedDocumentChunk"
    WHERE "uploadedDocumentId" = ${uploadedDocumentId}::uuid
      AND embedding IS NULL
    ORDER BY "chunkIndex" ASC
  `) as Array<{ id: string; chunkHash: string | null; text: string }>;

  if (chunks.length === 0) return;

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

  if (chunksToEmbed.length === 0) return;

  // 3. Batch generate new embeddings via the self-hosted pdf-service model
  for (let i = 0; i < chunksToEmbed.length; i += BATCH_SIZE) {
    const batch = chunksToEmbed.slice(i, i + BATCH_SIZE);
    const embeddings = await embedTexts(batch.map((chunk) => chunk.text));

    // 4. Update the database
    for (let j = 0; j < batch.length; j++) {
      const chunk = batch[j];
      const vectorString = JSON.stringify(embeddings[j]);

      await prisma.$executeRaw`
        UPDATE "UploadedDocumentChunk"
        SET embedding = ${vectorString}::vector,
            "embeddingModel" = ${EMBEDDING_MODEL},
            "embeddingVersion" = ${EMBEDDING_VERSION}
        WHERE id = ${chunk.id}::uuid
      `;
    }
  }
}
