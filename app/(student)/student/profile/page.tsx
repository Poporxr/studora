import { requireStudentUser } from "@/lib/auth/current-user";

import { StudentPublicProfileView } from "../user-profile/[profileId]/page";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; page?: string }>;
}) {
  const user = await requireStudentUser();

  return (
    <StudentPublicProfileView
      profileId={user.id}
      searchParams={searchParams}
      isOwnProfile
      viewer={user}
    />
  );
}
