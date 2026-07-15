-- The previous switch (to BAAI/bge-base-en-v1.5, 768-dim) OOM'd the pdf-service
-- instance in production. Downsizing to BAAI/bge-small-en-v1.5 (384-dim), which
-- fits comfortably in the instance's memory alongside PDF processing.
-- No embeddings had been backfilled with the 768-dim model yet, but clear
-- defensively in case any were written before the crash loop was noticed.

UPDATE "UploadedDocumentChunk"
SET "embedding" = NULL,
    "embeddingModel" = NULL,
    "embeddingVersion" = NULL
WHERE "embedding" IS NOT NULL;

ALTER TABLE "UploadedDocumentChunk" ALTER COLUMN "embedding" TYPE vector(384);
