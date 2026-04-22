import Link from "next/link";
import {
  Bell,
  Bookmark,
  ChevronRight,
  Download,
  LockKeyhole,
  LogOut,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { DefaultImage } from "../_components/default-image";
import { ThemeToggle } from "../_components/theme-toggle";

const accountItems = [
  {
    href: "/student/profile/edit",
    title: "Edit Profile",
    description: "Update your personal information",
    icon: UserRound,
  },
  {
    href: "/student/profile/security",
    title: "Change Password",
    description: "Keep your account secure",
    icon: LockKeyhole,
  },
  {
    href: "/student/profile/notifications",
    title: "Notification Settings",
    description: "Manage your preferences",
    icon: Bell,
  },
  {
    href: "/student/profile/privacy",
    title: "Privacy & Security",
    description: "Control your data",
    icon: ShieldCheck,
  },
];

const studyItems = [
  {
    href: "/student/profile/downloads",
    title: "Download History",
    description: "View your downloaded materials",
    icon: Download,
  },
  {
    href: "/student/profile/saved",
    title: "Saved Items",
    description: "View your bookmarks and favorites",
    icon: Bookmark,
  },
  {
    href: "/student/profile/statistics",
    title: "Study Statistics",
    description: "Track your learning progress",
    icon: UserRound,
  },
];

const statItems = [
  { value: "12", label: "Courses" },
  { value: "28", label: "Materials" },
  { value: "47", label: "Tools Used" },
];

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
  items: Array<{
    href: string;
    title: string;
    description: string;
    icon: typeof UserRound;
  }>;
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

export default function ProfilePage() {
  return (
    <div className="space-y-7 pb-4 sm:space-y-8">

<section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-5 shadow-[var(--student-shadow)] sm:px-5 sm:py-6 md:px-6 md:py-7">
  {/* Main profile row */}
  <div className="mt-5 flex items-center gap-4 md:gap-5">
    <DefaultImage
      alt="Student profile image"
      variant="avatar"
      initials="D"
      tone="violet"
      className="h-[64px] w-[64px] rounded-full border border-[var(--student-border)] md:h-[72px] md:w-[72px]"
    />

    <div className="min-w-0 flex-1">
      <h1 className="truncate text-[18px] font-semibold text-[var(--student-text)] md:text-[20px]">
        Dominic Okafor
      </h1>

      <p className="mt-0.5 truncate text-[13px] text-[var(--student-text-muted)]">
        dominic.okafor@student.edu.ng
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-[var(--student-text-muted)]">
        <span className="rounded-full border border-[var(--student-border)] bg-[var(--student-surface-2)] px-2.5 py-1">
          200 Level
        </span>
        <span className="rounded-full border border-[var(--student-border)] bg-[var(--student-surface-2)] px-2.5 py-1">
          Computer Science
        </span>
      </div>
    </div>
  </div>

  {/* Stats */}
  <div className="mt-6 grid grid-cols-3 border-t border-[var(--student-border)] pt-4">
    {statItems.map((item, index) => (
      <div
        key={item.label}
        className={`text-center ${
          index !== 0 ? "border-l border-[var(--student-border)]" : ""
        }`}
      >
        <p className="text-[20px] font-semibold text-[var(--student-text)] md:text-[22px]">
          {item.value}
        </p>
        <p className="mt-1 text-[11px] text-[var(--student-text-muted)] md:text-[12px]">
          {item.label}
        </p>
      </div>
    ))}
  </div>
</section>

      <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,rgba(79,70,229,0.10)_100%)] px-5 py-5 shadow-[0_16px_32px_rgba(79,70,229,0.08)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
              <span className="text-[18px]">👑</span>
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
              You&apos;re on Free Plan
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Upgrade to Pro for unlimited access and advanced features.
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
        <ProfileRow
          href="/logout"
          title="Log Out"
          description="Sign out from your account"
          icon={LogOut}
          danger
        />
      </section>
    </div>
  );
}
