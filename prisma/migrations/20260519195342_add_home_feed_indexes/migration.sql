-- CreateIndex
CREATE INDEX "Resource_universityId_status_visibility_createdAt_id_idx" ON "Resource"("universityId", "status", "visibility", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Resource_courseId_status_visibility_createdAt_id_idx" ON "Resource"("courseId", "status", "visibility", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Resource_status_visibility_createdAt_id_idx" ON "Resource"("status", "visibility", "createdAt", "id");
