import prisma from "@/lib/prisma";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_VERSION = "1";

export async function processDocumentEmbeddings(uploadedDocumentId: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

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

  // 3. Batch generate new embeddings via OpenAI
  const BATCH_SIZE = 100;
  for (let i = 0; i < chunksToEmbed.length; i += BATCH_SIZE) {
    const batch = chunksToEmbed.slice(i, i + BATCH_SIZE);
    
    const response = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        input: batch.map(c => c.text),
        model: EMBEDDING_MODEL
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API Error: ${response.status} - ${errorText}`);
    }

    const json = await response.json() as { data: Array<{ embedding: number[] }> };

    // 4. Update the database
    for (let j = 0; j < batch.length; j++) {
      const chunk = batch[j];
      const vectorArray = json.data[j].embedding;
      const vectorString = JSON.stringify(vectorArray);
      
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
