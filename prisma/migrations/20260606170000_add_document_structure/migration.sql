-- Extend document processing states for structured extraction quality.
ALTER TYPE "UploadedDocumentProcessingStatus" ADD VALUE IF NOT EXISTS 'READY_WITH_WARNINGS';
ALTER TYPE "UploadedDocumentProcessingStatus" ADD VALUE IF NOT EXISTS 'OCR_REQUIRED';
ALTER TYPE "UploadedDocumentProcessingStatus" ADD VALUE IF NOT EXISTS 'LOW_CONFIDENCE_EXTRACTION';

-- Parent document structure detected by the Python PDF service.
CREATE TABLE IF NOT EXISTS "UploadedDocumentSection" (
    "id" UUID NOT NULL,
    "uploadedDocumentId" UUID NOT NULL,
    "parentSectionId" UUID,
    "level" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "headingPath" TEXT[] NOT NULL,
    "pageStart" INTEGER,
    "pageEnd" INTEGER,
    "sortOrder" INTEGER NOT NULL,
    "confidence" DECIMAL(5,2),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadedDocumentSection_pkey" PRIMARY KEY ("id")
);

-- Stored summaries are introduced now so later broad-document retrieval can use them
-- without another schema round-trip.
CREATE TABLE IF NOT EXISTS "UploadedDocumentSummary" (
    "id" UUID NOT NULL,
    "uploadedDocumentId" UUID NOT NULL,
    "sectionId" UUID,
    "kind" TEXT NOT NULL,
    "title" TEXT,
    "summary" TEXT NOT NULL,
    "keyPoints" TEXT[] NOT NULL,
    "tokenCount" INTEGER,
    "model" TEXT,
    "sourceVersion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UploadedDocumentSummary_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "UploadedDocumentChunk"
    ADD COLUMN IF NOT EXISTS "sectionId" UUID,
    ADD COLUMN IF NOT EXISTS "contentPreview" TEXT,
    ADD COLUMN IF NOT EXISTS "previousChunkId" UUID,
    ADD COLUMN IF NOT EXISTS "nextChunkId" UUID;

CREATE INDEX IF NOT EXISTS "UploadedDocumentChunk_sectionId_idx" ON "UploadedDocumentChunk"("sectionId");
CREATE INDEX IF NOT EXISTS "UploadedDocumentChunk_uploadedDocumentId_pageStart_idx" ON "UploadedDocumentChunk"("uploadedDocumentId", "pageStart");
CREATE INDEX IF NOT EXISTS "UploadedDocumentSection_uploadedDocumentId_sortOrder_idx" ON "UploadedDocumentSection"("uploadedDocumentId", "sortOrder");
CREATE INDEX IF NOT EXISTS "UploadedDocumentSection_uploadedDocumentId_level_idx" ON "UploadedDocumentSection"("uploadedDocumentId", "level");
CREATE INDEX IF NOT EXISTS "UploadedDocumentSummary_uploadedDocumentId_kind_idx" ON "UploadedDocumentSummary"("uploadedDocumentId", "kind");
CREATE INDEX IF NOT EXISTS "UploadedDocumentSummary_sectionId_idx" ON "UploadedDocumentSummary"("sectionId");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'UploadedDocumentChunk_sectionId_fkey'
    ) THEN
        ALTER TABLE "UploadedDocumentChunk"
            ADD CONSTRAINT "UploadedDocumentChunk_sectionId_fkey"
            FOREIGN KEY ("sectionId") REFERENCES "UploadedDocumentSection"("id")
            ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'UploadedDocumentSection_uploadedDocumentId_fkey'
    ) THEN
        ALTER TABLE "UploadedDocumentSection"
            ADD CONSTRAINT "UploadedDocumentSection_uploadedDocumentId_fkey"
            FOREIGN KEY ("uploadedDocumentId") REFERENCES "UploadedDocument"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'UploadedDocumentSection_parentSectionId_fkey'
    ) THEN
        ALTER TABLE "UploadedDocumentSection"
            ADD CONSTRAINT "UploadedDocumentSection_parentSectionId_fkey"
            FOREIGN KEY ("parentSectionId") REFERENCES "UploadedDocumentSection"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'UploadedDocumentSummary_uploadedDocumentId_fkey'
    ) THEN
        ALTER TABLE "UploadedDocumentSummary"
            ADD CONSTRAINT "UploadedDocumentSummary_uploadedDocumentId_fkey"
            FOREIGN KEY ("uploadedDocumentId") REFERENCES "UploadedDocument"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'UploadedDocumentSummary_sectionId_fkey'
    ) THEN
        ALTER TABLE "UploadedDocumentSummary"
            ADD CONSTRAINT "UploadedDocumentSummary_sectionId_fkey"
            FOREIGN KEY ("sectionId") REFERENCES "UploadedDocumentSection"("id")
            ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
