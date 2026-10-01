import { embedText } from "@/lib/pdf-service-embeddings";
import prisma from "@/lib/prisma";

export type HybridChunkMatch = {
  chunkIndex: number;
  id: string;
  metadata: unknown;
  pageEnd: number | null;
  pageStart: number | null;
  sectionId: string | null;
  text: string;
};

let embeddingRetryAt = 0;

async function embedQuery(query: string): Promise<string | null> {
  if (Date.now() < embeddingRetryAt) return null;
  try {
    // Interactive queries must not wait for the bulk indexing timeout.
    const embedding = await embedText(query, 2000);
    return embedding ? JSON.stringify(embedding) : null;
  } catch (error) {
    embeddingRetryAt = Date.now() + 30_000;
    if (process.env.SAGE_DEBUG_TIMING === "1") console.warn("[chunk-retrieval] using keyword fallback", error);
    return null;
  }
}

/**
 * Real semantic (pgvector) + keyword (Postgres full-text) hybrid search over a
 * document's chunks, scoped to one uploadedDocumentId. Falls back to an empty
 * result (never throws) if the embedding service is unreachable, so callers
 * can layer a cheaper fallback on top.
 */
export async function searchHybridChunks(
  uploadedDocumentId: string,
  query: string,
  limit: number,
): Promise<HybridChunkMatch[]> {
  const queryEmbedding = await embedQuery(query);
  if (!queryEmbedding) return [];

  try {
    return await prisma.$queryRaw<HybridChunkMatch[]>`
      WITH vector_search AS (
        SELECT id, text, "chunkIndex", "sectionId", "pageStart", "pageEnd", metadata,
               1 - (embedding <=> ${queryEmbedding}::vector) AS vector_score
        FROM "UploadedDocumentChunk"
        WHERE "uploadedDocumentId" = ${uploadedDocumentId}::uuid
          AND embedding IS NOT NULL
        ORDER BY embedding <=> ${queryEmbedding}::vector
        LIMIT 30
      ),
      fts_search AS (
        SELECT id, text, "chunkIndex", "sectionId", "pageStart", "pageEnd", metadata,
               ts_rank(to_tsvector('english', text), plainto_tsquery('english', ${query})) AS fts_score
        FROM "UploadedDocumentChunk"
        WHERE "uploadedDocumentId" = ${uploadedDocumentId}::uuid
          AND to_tsvector('english', text) @@ plainto_tsquery('english', ${query})
        ORDER BY fts_score DESC
        LIMIT 30
      )
      SELECT
        COALESCE(v.id, f.id) AS id,
        COALESCE(v.text, f.text) AS text,
        COALESCE(v."chunkIndex", f."chunkIndex") AS "chunkIndex",
        COALESCE(v."sectionId", f."sectionId") AS "sectionId",
        COALESCE(v."pageStart", f."pageStart") AS "pageStart",
        COALESCE(v."pageEnd", f."pageEnd") AS "pageEnd",
        COALESCE(v.metadata, f.metadata) AS metadata,
        COALESCE(v.vector_score, 0) + COALESCE(f.fts_score, 0) * 0.2 AS score
      FROM vector_search v
      FULL OUTER JOIN fts_search f ON v.id = f.id
      ORDER BY score DESC
      LIMIT ${limit}
    `;
  } catch (error) {
    console.error("[chunk-retrieval] hybrid search failed", error);
    return [];
  }
}
