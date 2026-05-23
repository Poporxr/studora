import { requireStudentUser } from "@/lib/auth/current-user";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";

import { PersonalProfileForm } from "../../_components/student-settings-edit-forms";

export const revalidate = 0;

function getInitials({
  email,
  firstName,
  lastName,
}: {
  email: string;
  firstName: string | null;
  lastName: string | null;
}) {
  const source = [firstName, lastName].filter(Boolean).join(" ") || email;

  return (
    source
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "ST"
  );
}

export default async function StudentSettingsProfilePage() {
  const user = await requireStudentUser();
  const profileImageUrls = await getLatestProfileImageUrls([user.id]);

  return (
    <PersonalProfileForm
      initialValues={{
        bio: user.studentProfile?.bio ?? "",
        firstName: user.firstName ?? "",
        imageUrl:
          getResolvedProfileImageUrl({
            fallbackUrl: user.imageUrl,
            latestImageUrls: profileImageUrls,
            userId: user.id,
          }) ?? "",
        initials: getInitials(user),
        lastName: user.lastName ?? "",
        username: user.username ?? "",
      }}
    />
  );
}
