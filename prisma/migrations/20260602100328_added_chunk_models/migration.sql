-- CreateEnum
CREATE TYPE "UploadedDocumentProcessingStatus" AS ENUM ('NOT_STARTED', 'PENDING', 'READY', 'FAILED', 'UNSUPPORTED');

-- AlterTable
ALTER TABLE "UploadedDocument" ADD COLUMN     "processedAt" TIMESTAMP(3),
ADD COLUMN     "processingError" TEXT,
ADD COLUMN     "processingStatus" "UploadedDocumentProcessingStatus" NOT NULL DEFAULT 'NOT_STARTED';

-- CreateTable
CREATE TABLE "UploadedDocumentChunk" (
    "id" UUID NOT NULL,
    "uploadedDocumentId" UUID NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "pageStart" INTEGER,
    "pageEnd" INTEGER,
    "text" TEXT NOT NULL,
    "tokenCount" INTEGER,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadedDocumentChunk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UploadedDocumentChunk_uploadedDocumentId_idx" ON "UploadedDocumentChunk"("uploadedDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "UploadedDocumentChunk_uploadedDocumentId_chunkIndex_key" ON "UploadedDocumentChunk"("uploadedDocumentId", "chunkIndex");

-- CreateIndex
CREATE INDEX "UploadedDocument_checksum_idx" ON "UploadedDocument"("checksum");

-- CreateIndex
CREATE INDEX "UploadedDocument_processingStatus_idx" ON "UploadedDocument"("processingStatus");

-- AddForeignKey
ALTER TABLE "UploadedDocumentChunk" ADD CONSTRAINT "UploadedDocumentChunk_uploadedDocumentId_fkey" FOREIGN KEY ("uploadedDocumentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
