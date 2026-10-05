import { requireStudentUser } from "@/lib/auth/current-user";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProfileFieldForm } from "./profile-field-form";
import { ProfilePhotoForm } from "./profile-photo-form";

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

  const imageUrl =
    getResolvedProfileImageUrl({
      fallbackUrl: user.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: user.id,
    }) ?? "";
  return (
    <section className="mx-auto max-w-xl space-y-4 pb-6">
      <header className="mb-6">
        <Link
          href="/student/profile"
          className="mb-3 inline-flex min-h-10 items-center gap-2 text-sm font-semibold"
        >
          <ArrowLeft size={18} />
          Back to profile
        </Link>
        <h1 className="text-2xl font-bold">Edit profile</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--student-text-muted)]">
          Choose what to update. Each section saves separately and appears on
          your public profile.
        </p>
      </header>
      <ProfilePhotoForm
        imageUrl={imageUrl}
        name={[user.firstName, user.lastName].filter(Boolean).join(" ")}
        initials={getInitials(user)}
      />
      <ProfileFieldForm
        field="firstName"
        label="First name"
        description="The first name shown on your profile."
        initialValue={user.firstName ?? ""}
      />
      <ProfileFieldForm
        field="lastName"
        label="Last name"
        description="The last name shown on your profile."
        initialValue={user.lastName ?? ""}
      />
      <ProfileFieldForm
        field="username"
        label="Username"
        description="Your unique handle. Use letters, numbers, dots, underscores, or hyphens."
        initialValue={user.username ?? ""}
      />
      <ProfileFieldForm
        field="bio"
        label="Bio"
        description="Tell other students a little about yourself."
        initialValue={user.studentProfile?.bio ?? ""}
      />
      <p className="px-1 text-sm text-[var(--student-text-muted)]">
        Looking for something else?{" "}
        <Link
          href="/student/settings/university"
          className="font-semibold underline"
        >
          University details
        </Link>{" "}
        and{" "}
        <Link
          href="/student/settings/security"
          className="font-semibold underline"
        >
          account security
        </Link>{" "}
        have their own settings.
      </p>
    </section>
  );
}
