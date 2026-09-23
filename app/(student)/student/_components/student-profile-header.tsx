import Link from "next/link";
import { Check, Star } from "lucide-react";
import type { StudentPublicProfileData } from "../user-profile/[profileId]/page";
import { ExpandableDescription } from "./expandable-description";
import { StudentAvatar } from "./student-avatar";
import { ProfileImageZoom } from "./profile-image-zoom";
import { ProfileSubscriptionControls } from "./profile-subscription-controls";

export function StudentProfileHeader({
  profile,
  own,
}: {
  profile: StudentPublicProfileData;
  own: boolean;
}) {
  const avatar = (
    <StudentAvatar
      name={profile.name}
      initials={profile.initials}
      imageUrl={profile.imageUrl}
      size={72}
      subscriptionBadge={profile.subscriptionBadge}
    />
  );
  const connectionsHref = `/student/profile/connections?userId=${encodeURIComponent(profile.id)}`;
  return (
    <section className="mx-auto w-full max-w-[760px]">
      <div className="relative h-[108px] overflow-hidden bg-[#F7F9F9] sm:h-32 dark:bg-[#161616]">
        <div className="absolute -right-5 -top-5 h-36 w-3/5 rounded-bl-[80px] bg-[#E7E9EA]/70 dark:bg-[#1C1C1C]/70" />
      </div>
      <div className="px-5 pb-4">
        <div className="relative -mt-9 mb-3 flex items-end justify-between gap-3">
          <div className="rounded-full border-4 border-[var(--student-app-bg)] bg-[var(--student-surface)]">
            {profile.imageUrl ? (
              <ProfileImageZoom
                src={profile.imageUrl}
                alt={`${profile.name} profile image`}
                width={72}
                height={72}
                className="h-[72px] w-[72px] rounded-full object-cover"
              >
                {avatar}
              </ProfileImageZoom>
            ) : (
              avatar
            )}
          </div>
          <div className="pb-1">
            {own ? (
              <Link
                href="/student/profile/edit"
                className="inline-flex h-[34px] items-center rounded-full border border-[var(--student-border)] px-4 text-[13px] font-bold text-[var(--student-text)] hover:bg-[var(--student-surface-alt)]"
              >
                Edit profile
              </Link>
            ) : profile.isPerson ? (
              <ProfileSubscriptionControls
                initialSubscribed={profile.social.amISubscribed}
                userId={profile.id}
              />
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <h1 className="min-w-0 break-words text-xl font-extrabold tracking-tight text-[var(--student-text)]">
            {profile.name}
          </h1>
          {profile.isVerified ? (
            <span
              title="Verified student"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white"
            >
              <Check size={13} strokeWidth={3} />
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-sm text-[var(--student-text-muted)]">
          {profile.handle}
        </p>
        {profile.bio ? (
          <ExpandableDescription
            text={profile.bio}
            collapsedLines={3}
            className="mt-2.5 text-sm leading-5 text-[var(--student-text)]"
          />
        ) : null}
        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[13px] leading-5 text-[var(--student-text-muted)]">
          <span className="font-semibold text-[var(--student-accent)]">
            {profile.university}
          </span>
          <span aria-hidden="true">·</span>
          <span>{profile.program}</span>
          {profile.level ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{profile.level}</span>
            </>
          ) : null}
        </p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-[var(--student-text-muted)]">
          <Link href="?tab=posts" scroll={false}>
            <strong className="text-sm font-extrabold text-[var(--student-text)]">
              {profile.stats.posts}
            </strong>{" "}
            posts
          </Link>
          <Link href="?tab=uploads" scroll={false}>
            <strong className="text-sm font-extrabold text-[var(--student-text)]">
              {profile.stats.uploads}
            </strong>{" "}
            uploads
          </Link>
          {profile.isPerson ? (
            <>
              <Link href={`${connectionsHref}&tab=followers`}>
                <strong className="text-sm font-extrabold text-[var(--student-text)]">
                  {profile.social.subscribers.toLocaleString()}
                </strong>{" "}
                followers
              </Link>
              <Link href={`${connectionsHref}&tab=following`}>
                <strong className="text-sm font-extrabold text-[var(--student-text)]">
                  {profile.social.subscriptions.toLocaleString()}
                </strong>{" "}
                following
              </Link>
            </>
          ) : null}
        </div>
        {profile.badges.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {profile.badges.map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--student-accent)]"
              >
                <Star size={12} fill="currentColor" />
                {badge}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
