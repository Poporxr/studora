-- CreateEnum
CREATE TYPE "AdminMessageType" AS ENUM ('ANNOUNCEMENT', 'MAINTENANCE', 'NEW_FEATURE', 'RESOURCE_UPDATE', 'POLICY_SAFETY', 'ACCOUNT_NOTICE', 'PROMOTION');

-- CreateEnum
CREATE TYPE "AdminMessageChannel" AS ENUM ('IN_APP', 'EMAIL', 'BOTH');

-- CreateEnum
CREATE TYPE "AdminMessageAudience" AS ENUM ('ALL_STUDENTS', 'UNIVERSITY', 'FACULTY', 'DEPARTMENT', 'LEVEL', 'RESOURCE_UPLOADERS', 'WAITLIST', 'SPECIFIC_STUDENTS');

-- CreateEnum
CREATE TYPE "AdminMessageStatus" AS ENUM ('DRAFT', 'QUEUED', 'SCHEDULED', 'SENDING', 'SENT', 'CANCELED', 'FAILED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AdminMessageRecipientStatus" AS ENUM ('PENDING', 'DELIVERED', 'READ', 'EMAIL_SENT', 'FAILED', 'SKIPPED');

-- CreateTable
CREATE TABLE "AdminMessage" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "type" "AdminMessageType" NOT NULL DEFAULT 'ANNOUNCEMENT',
    "channel" "AdminMessageChannel" NOT NULL DEFAULT 'IN_APP',
    "audience" "AdminMessageAudience" NOT NULL DEFAULT 'ALL_STUDENTS',
    "audienceMeta" JSONB,
    "status" "AdminMessageStatus" NOT NULL DEFAULT 'DRAFT',
    "actionUrl" TEXT,
    "scheduledFor" TIMESTAMP(3),
    "queuedAt" TIMESTAMP(3),
    "sendingStartedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "canceledAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "estimatedRecipientCount" INTEGER NOT NULL DEFAULT 0,
    "deliveredCount" INTEGER NOT NULL DEFAULT 0,
    "readCount" INTEGER NOT NULL DEFAULT 0,
    "emailSentCount" INTEGER NOT NULL DEFAULT 0,
    "emailFailedCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" UUID,
    "universityId" UUID,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "AdminMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminMessageRecipient" (
    "id" UUID NOT NULL,
    "messageId" UUID NOT NULL,
    "recipientUserId" UUID,
    "recipientEmail" TEXT,
    "status" "AdminMessageRecipientStatus" NOT NULL DEFAULT 'PENDING',
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "emailQueuedAt" TIMESTAMP(3),
    "emailSentAt" TIMESTAMP(3),
    "emailFailedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminMessageRecipient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdminMessage_status_scheduledFor_createdAt_idx" ON "AdminMessage"("status", "scheduledFor", "createdAt");

-- CreateIndex
CREATE INDEX "AdminMessage_type_status_createdAt_idx" ON "AdminMessage"("type", "status", "createdAt");

-- CreateIndex
CREATE INDEX "AdminMessage_channel_status_idx" ON "AdminMessage"("channel", "status");

-- CreateIndex
CREATE INDEX "AdminMessage_audience_status_idx" ON "AdminMessage"("audience", "status");

-- CreateIndex
CREATE INDEX "AdminMessage_createdById_createdAt_idx" ON "AdminMessage"("createdById", "createdAt");

-- CreateIndex
CREATE INDEX "AdminMessage_universityId_status_idx" ON "AdminMessage"("universityId", "status");

-- CreateIndex
CREATE INDEX "AdminMessage_deletedAt_idx" ON "AdminMessage"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminMessageRecipient_messageId_recipientUserId_key" ON "AdminMessageRecipient"("messageId", "recipientUserId");

-- CreateIndex
CREATE UNIQUE INDEX "AdminMessageRecipient_messageId_recipientEmail_key" ON "AdminMessageRecipient"("messageId", "recipientEmail");

-- CreateIndex
CREATE INDEX "AdminMessageRecipient_recipientUserId_status_createdAt_idx" ON "AdminMessageRecipient"("recipientUserId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "AdminMessageRecipient_recipientEmail_status_createdAt_idx" ON "AdminMessageRecipient"("recipientEmail", "status", "createdAt");

-- CreateIndex
CREATE INDEX "AdminMessageRecipient_messageId_status_createdAt_idx" ON "AdminMessageRecipient"("messageId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "AdminMessageRecipient_readAt_idx" ON "AdminMessageRecipient"("readAt");

-- CreateIndex
CREATE INDEX "AdminMessageRecipient_emailSentAt_idx" ON "AdminMessageRecipient"("emailSentAt");

-- CreateIndex
CREATE INDEX "AdminMessageRecipient_emailFailedAt_idx" ON "AdminMessageRecipient"("emailFailedAt");

-- AddForeignKey
ALTER TABLE "AdminMessage" ADD CONSTRAINT "AdminMessage_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminMessage" ADD CONSTRAINT "AdminMessage_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "Institution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminMessageRecipient" ADD CONSTRAINT "AdminMessageRecipient_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "AdminMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminMessageRecipient" ADD CONSTRAINT "AdminMessageRecipient_recipientUserId_fkey" FOREIGN KEY ("recipientUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
