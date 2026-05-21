-- CreateEnum
CREATE TYPE "VerificationType" AS ENUM ('STUDENT_ID', 'MATRIC_NUMBER', 'UNIVERSITY_EMAIL', 'PROFILE_IDENTITY', 'CONTRIBUTOR', 'RESOURCE_SOURCE', 'OTHER');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'CANCELED', 'EXPIRED');

-- CreateTable
CREATE TABLE "Verification" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "studentProfileId" UUID,
    "universityId" UUID,
    "reviewedById" UUID,
    "documentId" UUID,
    "type" "VerificationType" NOT NULL DEFAULT 'STUDENT_ID',
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "identifier" TEXT,
    "evidence" JSONB,
    "reviewerNote" TEXT,
    "rejectionReason" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Verification_userId_status_createdAt_idx" ON "Verification"("userId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Verification_studentProfileId_type_status_idx" ON "Verification"("studentProfileId", "type", "status");

-- CreateIndex
CREATE INDEX "Verification_universityId_type_status_idx" ON "Verification"("universityId", "type", "status");

-- CreateIndex
CREATE INDEX "Verification_reviewedById_reviewedAt_idx" ON "Verification"("reviewedById", "reviewedAt");

-- CreateIndex
CREATE INDEX "Verification_documentId_idx" ON "Verification"("documentId");

-- CreateIndex
CREATE INDEX "Verification_deletedAt_idx" ON "Verification"("deletedAt");

-- AddForeignKey
ALTER TABLE "Verification" ADD CONSTRAINT "Verification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Verification" ADD CONSTRAINT "Verification_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Verification" ADD CONSTRAINT "Verification_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "Institution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Verification" ADD CONSTRAINT "Verification_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Verification" ADD CONSTRAINT "Verification_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE SET NULL ON UPDATE CASCADE;
