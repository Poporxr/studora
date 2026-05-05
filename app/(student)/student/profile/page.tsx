import Link from "next/link";
import {
  ChevronRight,
  UserRound,
} from "lucide-react";

import {
  EnrollmentStatus,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { DefaultImage } from "../_components/default-image";
import { StudentLogoutRow } from "../_components/student-logout-row";
import {
  accountItems,
  studyItems,
} from "../_components/student-profile-page-data";
import { ThemeToggle } from "../_components/theme-toggle";

type ProfileStat = {
  value: string;
  label: string;
};

function getDisplayName(user: Awaited<ReturnType<typeof requireStudentUser>>) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatCount(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact" }).format(value);
}

function formatLevel(name: string | null | undefined) {
  if (!name) {
    return "Level not set";
  }

  const levelMatch = name.match(/\d{3,4}/);

  if (!levelMatch) {
    return name.toLowerCase().includes("level") ? name : `${name} Level`;
  }

  const levelNumber = Number(levelMatch[0]);
  const normalizedLevel =
    levelNumber >= 1000 ? levelNumber % 1000 || levelNumber : levelNumber;

  return `${normalizedLevel} Level`;
}

async function getProfilePageData(
  user: Awaited<ReturnType<typeof requireStudentUser>>,
) {
  const studentProfileId = user.studentProfile?.id;

  const [
    studentProfile,
    courseCount,
    downloadedResources,
    bookmarkedResources,
    toolSessionCount,
    subscription,
  ] = await Promise.all([
    studentProfileId
      ? prisma.studentProfile.findUnique({
          where: { id: studentProfileId },
          select: {
            matricNumber: true,
            level: { select: { name: true } },
            department: { select: { name: true } },
            faculty: { select: { name: true } },
          },
        })
      : null,
    studentProfileId
      ? prisma.courseEnrollment.count({
          where: {
            studentProfileId,
            status: EnrollmentStatus.ACTIVE,
          },
        })
      : 0,
    prisma.resourceDownload.findMany({
      where: { userId: user.id },
      distinct: ["resourceId"],
      select: { resourceId: true },
    }),
    prisma.resourceBookmark.findMany({
      where: { userId: user.id },
      select: { resourceId: true },
    }),
    prisma.toolSession.count({
      where: {
        userId: user.id,
        deletedAt: null,
      },
    }),
    prisma.subscription.findFirst({
      where: {
        userId: user.id,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] },
      },
      orderBy: [{ currentPeriodEnd: "desc" }, { startedAt: "desc" }],
      select: {
        status: true,
        plan: {
          select: {
            name: true,
            tier: true,
          },
        },
      },
    }),
  ]);

  const materialCount = new Set([
    ...downloadedResources.map((resource) => resource.resourceId),
    ...bookmarkedResources.map((resource) => resource.resourceId),
  ]).size;

  return {
    studentProfile,
    planName: subscription?.plan.name ?? "Free Plan",
    planTier: subscription?.plan.tier ?? "FREE",
    isTrialing: subscription?.status === SubscriptionStatus.TRIALING,
    stats: [
      { value: formatCount(courseCount), label: "Courses" },
      { value: formatCount(materialCount), label: "Materials" },
      { value: formatCount(toolSessionCount), label: "Tools Used" },
    ] satisfies ProfileStat[],
  };
}

function ProfileRow({
  href,
  title,
  description,
  icon: Icon,
  danger = false,
}: {
  href: string;
  title: string;
  description: string;
  icon: typeof UserRound;
  danger?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group flex items-center gap-3 px-4 py-4 transition first:rounded-t-[22px] last:rounded-b-[22px] ${
        danger
          ? "hover:bg-red-500/10 dark:hover:bg-red-500/12"
          : "hover:bg-[var(--student-surface-alt)]"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${
          danger
            ? "bg-red-500/10 text-red-600 ring-1 ring-red-500/15"
            : "bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]"
        }`}
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <h3
          className={`text-[15px] font-semibold tracking-tight ${
            danger ? "text-red-600" : "text-[var(--student-text)]"
          }`}
        >
          {title}
        </h3>
        <p className="mt-0.5 text-[13px] leading-5 text-[var(--student-text-muted)]">
          {description}
        </p>
      </div>

      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition ${
          danger
            ? "group-hover:bg-red-500/12 group-hover:text-red-500 dark:group-hover:bg-red-500/14 dark:group-hover:text-red-400"
            : "group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)]"
        }`}
      >
        <ChevronRight className="h-4 w-4" />
      </div>
    </Link>
  );
}

function ProfileSection({
  title,
  items,
}: {
  title: string;
  items: readonly {
    href: string;
    title: string;
    description: string;
    icon: typeof UserRound;
  }[];
}) {
  return (
    <section className="space-y-3.5">
      <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
        {title}
      </h2>
      <div className="divide-y overflow-hidden rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)] divide-[var(--student-border)]">
        {items.map((item) => (
          <ProfileRow key={item.title} {...item} />
        ))}
      </div>
    </section>
  );
}

function ProfileAppearanceSection() {
  return (
    <section className="space-y-3.5">
      <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
        Appearance
      </h2>
      <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)]">
              Dark mode
            </h3>
            <p className="mt-0.5 text-[13px] leading-5 text-[var(--student-text-muted)]">
              Switch the app theme.
            </p>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </section>
  );
}

export default async function ProfilePage() {
  const user = await requireStudentUser();
  const profileData = await getProfilePageData(user);
  const displayName = getDisplayName(user);
  const initials = getInitials(displayName);
  const levelLabel = formatLevel(profileData.studentProfile?.level?.name);
  const departmentLabel =
    profileData.studentProfile?.department?.name ?? "Department not set";
  const planLabel = profileData.isTrialing
    ? `${profileData.planName} Trial`
    : profileData.planName;

  return (
    <div className="space-y-7 pb-4 sm:space-y-8">

<section className="overflow-hidden rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">

  {/* Cover banner */}
  <div className="relative h-[72px] bg-gradient-to-br from-[#3C3489] via-[#7F77DD] to-[#AFA9EC]">
    <div className="absolute right-4 top-3 flex gap-2">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-1.5 w-1.5 rounded-full bg-white/40" />
      ))}
    </div>
  </div>

  <div className="px-5 pb-5">

    {/* Avatar row */}
    <div className="-mt-8 mb-3.5 flex items-end justify-between">
      <DefaultImage
        alt="Student profile image"
        variant="avatar"
        initials={initials}
        tone="violet"
        className="h-[64px] w-[64px] rounded-full border-[3px] border-[var(--student-surface)]"
      />
      <button className="rounded-full border border-[var(--student-border)] bg-[var(--student-surface-2)] px-4 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-border)]">
        Edit profile
      </button>
    </div>

    {/* Name + email */}
    <h1 className="truncate text-[18px] font-semibold text-[var(--student-text)]">
      {displayName}
    </h1>
    <p className="mt-0.5 mb-3 truncate text-[13px] text-[var(--student-text-muted)]">
      {user.email}
    </p>

    {/* Tags */}
    <div className="mb-4 flex flex-wrap gap-1.5">
      <span className="rounded-full bg-[#EEEDFE] px-2.5 py-1 text-[11px] font-medium text-[#3C3489]">
        {levelLabel}
      </span>
      <span className="rounded-full bg-[#E1F5EE] px-2.5 py-1 text-[11px] font-medium text-[#0F6E56]">
        {departmentLabel}
      </span>
      {profileData.studentProfile?.matricNumber ? (
        <span className="rounded-full bg-[var(--student-surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--student-text-muted)]">
          {profileData.studentProfile.matricNumber}
        </span>
      ) : null}
    </div>

    {/* Stats */}
    <div className="grid grid-cols-3 overflow-hidden rounded-[12px] border border-[var(--student-border)]">
      {profileData.stats.map((item, index) => (
        <div
          key={item.label}
          className={`bg-[var(--student-surface-2)] py-3 text-center ${
            index !== 0 ? "border-l border-[var(--student-border)]" : ""
          }`}
        >
          <p className="text-[20px] font-semibold text-[var(--student-text)]">
            {item.value}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--student-text-muted)]">
            {item.label}
          </p>
        </div>
      ))}
    </div>

  </div>
</section>

      <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,rgba(79,70,229,0.10)_100%)] px-5 py-5 shadow-[0_16px_32px_rgba(79,70,229,0.08)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
              <span className="text-[18px]">👑</span>
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
              You&apos;re on {planLabel}
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              {profileData.planTier === "FREE"
                ? "Upgrade to Pro for unlimited access and advanced features."
                : "Your study workspace has access to the features included in this plan."}
            </p>
          </div>
          <button
            type="button"
            className="inline-flex shrink-0 rounded-full bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
          >
            Upgrade
          </button>
        </div>
      </section>

      <ProfileSection title="Account" items={accountItems} />
      <ProfileAppearanceSection />
      <ProfileSection title="Study" items={studyItems} />

      <section className="overflow-hidden rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">
        <StudentLogoutRow />
      </section>
    </div>
  );
}
