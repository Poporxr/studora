-- CreateEnum
CREATE TYPE "ResourceReportReason" AS ENUM ('INAPPROPRIATE', 'COPYRIGHT', 'MISLEADING', 'SPAM', 'WRONG_COURSE', 'BROKEN_FILE', 'OTHER');

-- CreateEnum
CREATE TYPE "ResourceReportStatus" AS ENUM ('OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED');

-- CreateTable
CREATE TABLE "ResourceReport" (
    "id" UUID NOT NULL,
    "resourceId" UUID NOT NULL,
    "reporterId" UUID NOT NULL,
    "reviewedById" UUID,
    "reason" "ResourceReportReason" NOT NULL,
    "note" TEXT,
    "status" "ResourceReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolutionNote" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "ResourceReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResourceReport_resourceId_reporterId_key" ON "ResourceReport"("resourceId", "reporterId");

-- CreateIndex
CREATE INDEX "ResourceReport_resourceId_status_createdAt_idx" ON "ResourceReport"("resourceId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "ResourceReport_reporterId_createdAt_idx" ON "ResourceReport"("reporterId", "createdAt");

-- CreateIndex
CREATE INDEX "ResourceReport_status_createdAt_idx" ON "ResourceReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ResourceReport_reviewedById_reviewedAt_idx" ON "ResourceReport"("reviewedById", "reviewedAt");

-- AddForeignKey
ALTER TABLE "ResourceReport" ADD CONSTRAINT "ResourceReport_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceReport" ADD CONSTRAINT "ResourceReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceReport" ADD CONSTRAINT "ResourceReport_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
