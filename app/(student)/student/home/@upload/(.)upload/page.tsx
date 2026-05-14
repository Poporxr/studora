import { getStudentResourceUploadOptions } from "@/lib/student-resource-upload-options";

import { StudentDashboardUploadClient } from "../../upload/student-dashboard-upload-client";

export default async function InterceptedDashboardUploadPage() {
  const { courses } = await getStudentResourceUploadOptions();

  return <StudentDashboardUploadClient courses={courses} />;
}
