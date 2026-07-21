-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "createdById" UUID,
ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "sourceTemplateId" UUID,
ADD COLUMN     "usageCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ResourceSubmission" ADD COLUMN     "courseLabel" TEXT;

-- CreateIndex
CREATE INDEX "Course_isVerified_idx" ON "Course"("isVerified");

-- AddForeignKey
ALTER TABLE "Course" ADD CONSTRAINT "Course_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Course" ADD CONSTRAINT "Course_sourceTemplateId_fkey" FOREIGN KEY ("sourceTemplateId") REFERENCES "CourseTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

