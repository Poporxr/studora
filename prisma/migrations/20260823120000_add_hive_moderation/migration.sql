CREATE TYPE "ContentModerationTargetType" AS ENUM ('RESOURCE', 'UPLOADED_DOCUMENT');
CREATE TYPE "ContentModerationProvider" AS ENUM ('HIVE');
CREATE TYPE "ContentModerationStatus" AS ENUM ('PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED', 'NEEDS_REVIEW', 'FAILED');
CREATE TYPE "ContentModerationDecision" AS ENUM ('APPROVED', 'REJECTED', 'NEEDS_REVIEW');
CREATE TYPE "ViolationAction" AS ENUM ('WARNED', 'FINAL_WARNING', 'SUSPENDED', 'DEACTIVATED', 'ADMIN_REVIEW');

CREATE TABLE "ContentModerationReview" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "targetType" "ContentModerationTargetType" NOT NULL,
    "targetId" UUID NOT NULL,
    "userId" UUID,
    "resourceId" UUID,
    "uploadedDocumentId" UUID,
    "provider" "ContentModerationProvider" NOT NULL DEFAULT 'HIVE',
    "providerProjectId" TEXT,
    "providerTaskId" TEXT,
    "providerResponseId" TEXT,
    "status" "ContentModerationStatus" NOT NULL DEFAULT 'PENDING',
    "decision" "ContentModerationDecision",
    "policyCategory" TEXT,
    "points" INTEGER NOT NULL DEFAULT 0,
    "score" DOUBLE PRECISION,
    "reason" TEXT,
    "metadata" JSONB,
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentModerationReview_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserViolationEvent" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "resourceId" UUID,
    "uploadedDocumentId" UUID,
    "reviewId" UUID,
    "category" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "action" "ViolationAction" NOT NULL,
    "reason" TEXT,
    "metadata" JSONB,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserViolationEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ContentModerationReview_targetType_targetId_idx" ON "ContentModerationReview"("targetType", "targetId");
CREATE INDEX "ContentModerationReview_userId_status_createdAt_idx" ON "ContentModerationReview"("userId", "status", "createdAt");
CREATE INDEX "ContentModerationReview_resourceId_status_idx" ON "ContentModerationReview"("resourceId", "status");
CREATE INDEX "ContentModerationReview_uploadedDocumentId_status_idx" ON "ContentModerationReview"("uploadedDocumentId", "status");
CREATE INDEX "ContentModerationReview_provider_providerTaskId_idx" ON "ContentModerationReview"("provider", "providerTaskId");
CREATE INDEX "ContentModerationReview_status_createdAt_idx" ON "ContentModerationReview"("status", "createdAt");

CREATE INDEX "UserViolationEvent_userId_expiresAt_idx" ON "UserViolationEvent"("userId", "expiresAt");
CREATE INDEX "UserViolationEvent_resourceId_idx" ON "UserViolationEvent"("resourceId");
CREATE INDEX "UserViolationEvent_uploadedDocumentId_idx" ON "UserViolationEvent"("uploadedDocumentId");
CREATE INDEX "UserViolationEvent_reviewId_idx" ON "UserViolationEvent"("reviewId");
CREATE INDEX "UserViolationEvent_action_createdAt_idx" ON "UserViolationEvent"("action", "createdAt");

ALTER TABLE "ContentModerationReview" ADD CONSTRAINT "ContentModerationReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ContentModerationReview" ADD CONSTRAINT "ContentModerationReview_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContentModerationReview" ADD CONSTRAINT "ContentModerationReview_uploadedDocumentId_fkey" FOREIGN KEY ("uploadedDocumentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserViolationEvent" ADD CONSTRAINT "UserViolationEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserViolationEvent" ADD CONSTRAINT "UserViolationEvent_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "UserViolationEvent" ADD CONSTRAINT "UserViolationEvent_uploadedDocumentId_fkey" FOREIGN KEY ("uploadedDocumentId") REFERENCES "UploadedDocument"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "UserViolationEvent" ADD CONSTRAINT "UserViolationEvent_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "ContentModerationReview"("id") ON DELETE SET NULL ON UPDATE CASCADE;
