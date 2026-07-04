-- AlterTable
ALTER TABLE "UploadedDocumentChunk" ADD COLUMN     "chunkHash" TEXT,
ADD COLUMN     "embedding" vector(1536),
ADD COLUMN     "embeddingModel" TEXT,
ADD COLUMN     "embeddingVersion" TEXT,
ADD COLUMN     "heading" TEXT,
ADD COLUMN     "headingPath" TEXT[],
ADD COLUMN     "sectionNumber" TEXT;

-- CreateIndex
CREATE INDEX "UploadedDocumentChunk_chunkHash_idx" ON "UploadedDocumentChunk"("chunkHash");
