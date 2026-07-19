-- DropForeignKey
ALTER TABLE "AcademicLevel" DROP CONSTRAINT "AcademicLevel_universityId_fkey";

-- DropForeignKey
ALTER TABLE "Department" DROP CONSTRAINT "Department_universityId_fkey";

-- DropForeignKey
ALTER TABLE "Faculty" DROP CONSTRAINT "Faculty_universityId_fkey";

-- DropIndex
DROP INDEX "AcademicLevel_universityId_code_key";

-- DropIndex
DROP INDEX "AcademicLevel_universityId_idx";

-- DropIndex
DROP INDEX "AcademicLevel_universityId_rank_key";

-- DropIndex
DROP INDEX "Department_universityId_code_key";

-- DropIndex
DROP INDEX "Department_universityId_isActive_idx";

-- DropIndex
DROP INDEX "Faculty_universityId_code_key";

-- DropIndex
DROP INDEX "Faculty_universityId_isActive_idx";

-- DropIndex
DROP INDEX "Faculty_universityId_name_key";

-- AlterTable
ALTER TABLE "AcademicLevel" DROP COLUMN "universityId";

-- AlterTable
ALTER TABLE "Department" DROP COLUMN "universityId";

-- AlterTable
ALTER TABLE "Faculty" DROP COLUMN "universityId";

-- AlterTable
ALTER TABLE "Resource" ADD COLUMN     "courseLabel" TEXT;

-- CreateTable
CREATE TABLE "UniversityDepartment" (
    "id" UUID NOT NULL,
    "universityId" UUID NOT NULL,
    "departmentId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UniversityDepartment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseTemplate" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "facultyId" UUID,
    "departmentId" UUID,
    "levelId" UUID,
    "creditUnits" INTEGER,
    "semester" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UniversityDepartment_departmentId_idx" ON "UniversityDepartment"("departmentId");

-- CreateIndex
CREATE UNIQUE INDEX "UniversityDepartment_universityId_departmentId_key" ON "UniversityDepartment"("universityId", "departmentId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseTemplate_code_key" ON "CourseTemplate"("code");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicLevel_code_key" ON "AcademicLevel"("code");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicLevel_rank_key" ON "AcademicLevel"("rank");

-- CreateIndex
CREATE UNIQUE INDEX "Department_code_key" ON "Department"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Faculty_code_key" ON "Faculty"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Faculty_name_key" ON "Faculty"("name");

-- AddForeignKey
ALTER TABLE "UniversityDepartment" ADD CONSTRAINT "UniversityDepartment_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UniversityDepartment" ADD CONSTRAINT "UniversityDepartment_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseTemplate" ADD CONSTRAINT "CourseTemplate_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseTemplate" ADD CONSTRAINT "CourseTemplate_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseTemplate" ADD CONSTRAINT "CourseTemplate_levelId_fkey" FOREIGN KEY ("levelId") REFERENCES "AcademicLevel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

