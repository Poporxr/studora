import { getStudentResourceUploadOptions } from "@/lib/student-resource-upload-options";

import { StudentDashboardUploadClient } from "./student-dashboard-upload-client";

export default async function DashboardUploadPage() {
  const { courses } = await getStudentResourceUploadOptions();

  return <StudentDashboardUploadClient courses={courses} />;
}
