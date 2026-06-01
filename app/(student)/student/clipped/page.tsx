import { StudentProfileSavedClient } from "../_components/student-profile-saved-client";
import { getStudentProfileSavedPageData } from "../_components/student-profile-saved-page-data";

export default async function StudentClippedPage() {
  const items = await getStudentProfileSavedPageData();

  return <StudentProfileSavedClient initialItems={items} />;
}
