import { getStudentHomeRightRailData } from "@/lib/student-home-feed";

import { StudentDashboardFeedClient } from "./student-dashboard-feed-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rightRail = await getStudentHomeRightRailData();

  return <StudentDashboardFeedClient rightRail={rightRail} />;
}
