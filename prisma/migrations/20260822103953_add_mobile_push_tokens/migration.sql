-- Add push delivery support for mobile devices and admin broadcasts.
ALTER TYPE "AdminMessageChannel" ADD VALUE IF NOT EXISTS 'PUSH';

DO $$ BEGIN
  CREATE TYPE "PushTokenPlatform" AS ENUM ('ANDROID', 'IOS', 'WEB', 'UNKNOWN');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "Notification"
  ADD COLUMN IF NOT EXISTS "pushSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "pushFailedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "pushFailureReason" TEXT;

CREATE TABLE IF NOT EXISTS "MobilePushToken" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "token" TEXT NOT NULL,
  "platform" "PushTokenPlatform" NOT NULL DEFAULT 'UNKNOWN',
  "deviceId" TEXT,
  "appVersion" TEXT,
  "buildVersion" TEXT,
  "projectId" TEXT,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "disabledAt" TIMESTAMP(3),
  "failureCount" INTEGER NOT NULL DEFAULT 0,
  "lastFailureAt" TIMESTAMP(3),
  "lastFailureReason" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "MobilePushToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "MobilePushToken_token_key" ON "MobilePushToken"("token");
CREATE INDEX IF NOT EXISTS "MobilePushToken_userId_enabled_lastSeenAt_idx" ON "MobilePushToken"("userId", "enabled", "lastSeenAt");
CREATE INDEX IF NOT EXISTS "MobilePushToken_platform_enabled_idx" ON "MobilePushToken"("platform", "enabled");
CREATE INDEX IF NOT EXISTS "MobilePushToken_deviceId_idx" ON "MobilePushToken"("deviceId");
CREATE INDEX IF NOT EXISTS "Notification_pushSentAt_idx" ON "Notification"("pushSentAt");
CREATE INDEX IF NOT EXISTS "Notification_pushFailedAt_idx" ON "Notification"("pushFailedAt");

DO $$ BEGIN
  ALTER TABLE "MobilePushToken"
    ADD CONSTRAINT "MobilePushToken_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "AdminMessage"
  ADD COLUMN IF NOT EXISTS "pushSentCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "pushFailedCount" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "AdminMessageRecipient"
  ADD COLUMN IF NOT EXISTS "pushQueuedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "pushSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "pushFailedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "AdminMessageRecipient_pushSentAt_idx" ON "AdminMessageRecipient"("pushSentAt");
CREATE INDEX IF NOT EXISTS "AdminMessageRecipient_pushFailedAt_idx" ON "AdminMessageRecipient"("pushFailedAt");
