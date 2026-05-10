import { requireStudentUser } from "@/lib/auth/current-user";
import {ProfileTwoColumnLayout} from "./ProfileLayout";

import { StudentPublicProfileView } from "../user-profile/[profileId]/page";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const user = await requireStudentUser();

  return (
    <StudentPublicProfileView
      profileId={user.id}
      searchParams={searchParams}
      isOwnProfile
    />
  );
}
