import { requireStudentUser } from "@/lib/auth/current-user";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { getStudentResourceUploadOptions } from "@/lib/student-resource-upload-options";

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
  const user = await requireStudentUser();
  const [profileImageUrls, uploadOptions] = await Promise.all([
    getLatestProfileImageUrls([user.id]),
    getStudentResourceUploadOptions(),
  ]);
  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.username ||
    user.email;

  return (
    <StudentDashboardFeedClient
      uploadCourses={uploadOptions.courses}
      viewer={{
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: user.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: user.id,
        }),
        initials: getInitials(name),
        userId: user.id,
      }}
    />
  );
}
