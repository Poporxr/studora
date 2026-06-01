import { StudentBookmarksClient } from "../_components/student-bookmarks-client";
import { getStudentBookmarksPageData } from "../_components/student-bookmarks-data";

export const dynamic = "force-dynamic";

export default async function StudentBookmarksPage() {
  const data = await getStudentBookmarksPageData();

  return (
    <StudentBookmarksClient
      initialItems={data.items}
      initialNextCursor={data.nextCursor}
      initialTotalBookmarks={data.totalBookmarks}
      viewerImageUrl={data.viewerImageUrl}
      viewerInitials={data.viewerInitials}
      viewerUserId={data.viewerUserId}
    />
  );
}
