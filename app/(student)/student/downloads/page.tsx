import { StudentProfileDownloadsClient } from "../_components/student-profile-downloads-client";
import { getStudentProfileDownloadsPageData } from "../_components/student-profile-downloads-page-data";

export const dynamic = "force-dynamic";

export default async function StudentDownloadsPage() {
  const resources = await getStudentProfileDownloadsPageData();

  return <StudentProfileDownloadsClient initialResources={resources} />;
}
