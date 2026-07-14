-- Switching the embedding provider from OpenAI text-embedding-3-small (1536-dim)
-- to the self-hosted BAAI/bge-base-en-v1.5 model (768-dim, served by pdf-service).
-- Existing embeddings are from a different model/vector space and are not
-- comparable to the new ones, so they must be cleared before the column can be
-- resized; lib/embeddings-service.ts backfills them again afterwards.

UPDATE "UploadedDocumentChunk"
SET "embedding" = NULL,
    "embeddingModel" = NULL,
    "embeddingVersion" = NULL
WHERE "embedding" IS NOT NULL;

ALTER TABLE "UploadedDocumentChunk" ALTER COLUMN "embedding" TYPE vector(768);
