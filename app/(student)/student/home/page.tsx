import { getStudentHomePageData } from "@/lib/student-home-feed";

import { StudentDashboardFeedClient } from "./student-dashboard-feed-client";

export const dynamic = "force-dynamic";

function getInitials(value: string) {
  return value
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default async function HomePage() {
  const { initialFeed, user } = await getStudentHomePageData();
  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.username ||
    user.email;

  return (
    <StudentDashboardFeedClient
      initialFeed={initialFeed}
      viewer={{
        imageUrl: user.imageUrl,
        initials: getInitials(name),
        userId: user.id,
      }}
    />
  );
}
