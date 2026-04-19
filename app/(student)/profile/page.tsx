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
  SquarePen,
  UserRound,
} from "lucide-react";

import { DefaultImage } from "../_components/default-image";
import { ThemeToggle } from "../_components/theme-toggle";

const accountItems = [
  {
    href: "/profile/edit",
    title: "Edit Profile",
    description: "Update your personal information",
    icon: SquarePen,
  },
  {
    href: "/profile/security",
    title: "Change Password",
    description: "Keep your account secure",
    icon: LockKeyhole,
  },
  {
    href: "/profile/notifications",
    title: "Notification Settings",
    description: "Manage your preferences",
    icon: Bell,
  },
  {
    href: "/profile/privacy",
    title: "Privacy & Security",
    description: "Control your data",
    icon: ShieldCheck,
  },
];

const studyItems = [
  {
    href: "/profile/downloads",
    title: "Download History",
    description: "View your downloaded materials",
    icon: Download,
  },
  {
    href: "/profile/saved",
    title: "Saved Items",
    description: "View your bookmarks and favorites",
    icon: Bookmark,
  },
  {
    href: "/profile/statistics",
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
      className="group flex items-center gap-3 px-4 py-4 transition first:rounded-t-[22px] last:rounded-b-[22px] hover:bg-slate-50"
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${
          danger
            ? "bg-red-50 text-red-600 ring-1 ring-red-100"
            : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
        }`}
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <h3
          className={`text-[15px] font-semibold tracking-tight ${
            danger ? "text-red-600" : "text-slate-900"
          }`}
        >
          {title}
        </h3>
        <p className="mt-0.5 text-[13px] leading-5 text-slate-500">
          {description}
        </p>
      </div>

      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition group-hover:bg-indigo-50 group-hover:text-indigo-600">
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
      <h2 className="text-[18px] font-semibold tracking-tight text-slate-950">
        {title}
      </h2>
      <div className="overflow-hidden rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)] divide-y divide-slate-100">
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
      <h2 className="text-[18px] font-semibold tracking-tight text-slate-950">
        Appearance
      </h2>
      <div className="rounded-[24px] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Dark mode
            </h3>
            <p className="mt-0.5 text-[13px] leading-5 text-slate-500">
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

      {/* ── MOBILE profile header ── */}
      <section className="space-y-5 pt-1 md:hidden">
        {/* Page title row */}
        <div className="flex items-center justify-between">
          <h1 className="text-[2.25rem] font-semibold leading-none tracking-tight text-slate-950">
            Profile
          </h1>
          <button
            type="button"
            aria-label="Open profile settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-600 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
          >
            <Settings className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
        </div>

        {/* Profile card */}
        <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          {/* Avatar + name row */}
          <div className="flex items-start gap-4 mb-5">
            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials="D"
              tone="violet"
              className="h-[72px] w-[72px] shrink-0 rounded-full border-[3px] border-white shadow-[0_0_0_1px_#e0e7ff,0_8px_20px_rgba(99,102,241,0.18)]"
            />
            <div className="min-w-0 flex-1 pt-1">
              <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700 ring-1 ring-indigo-100">
                200 Level
              </span>
              <h2 className="mt-2 text-[22px] font-semibold leading-tight tracking-tight text-slate-950">
                Dominic Okafor
              </h2>
              <p className="mt-1 text-[13px] text-slate-500 truncate">
                dominic.okafor@student.edu.ng
              </p>
            </div>
          </div>

          {/* Divider */}
          <div className="h-px bg-slate-100 mb-4" />

          {/* Stats grid */}
          <div className="grid grid-cols-3 gap-2.5">
            {statItems.map((item) => (
              <div
                key={item.label}
                className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 px-3 py-3.5 text-center"
              >
                <p className="text-[26px] font-semibold leading-none tracking-tight text-slate-950">
                  {item.value}
                </p>
                <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── DESKTOP profile header ── */}
      <section className="hidden rounded-[28px] border border-[#e2e8f0] bg-white p-7 shadow-[0_16px_40px_rgba(15,23,42,0.06)] md:block">
        <div className="flex items-center gap-6">
          {/* Avatar */}
          <DefaultImage
            alt="Student profile image"
            variant="avatar"
            initials="D"
            tone="violet"
            className="h-[92px] w-[92px] shrink-0 rounded-full border-[3px] border-white shadow-[0_0_0_1px_#e0e7ff,0_12px_28px_rgba(99,102,241,0.2)]"
          />

          {/* Name + stats */}
          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700 ring-1 ring-indigo-100">
              200 Level
            </span>
            <h1 className="mt-2.5 text-[2.25rem] font-semibold leading-none tracking-tight text-slate-950">
              Dominic Okafor
            </h1>
            <p className="mt-1.5 text-[14px] text-slate-500">
              dominic.okafor@student.edu.ng
            </p>
            <div className="mt-4 flex gap-2.5">
              {statItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3"
                >
                  <p className="text-[22px] font-semibold leading-none tracking-tight text-slate-950">
                    {item.value}
                  </p>
                  <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex shrink-0 flex-col items-end gap-2.5">
            <Link
              href="/profile/edit"
              className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2.5 text-[13px] font-semibold text-white shadow-[0_8px_18px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
            >
              <SquarePen className="h-3.5 w-3.5" strokeWidth={2} />
              Edit Profile
            </Link>
            <button
              type="button"
              aria-label="Open profile settings"
              className="inline-flex items-center gap-2 rounded-full border border-[#e2e8f0] bg-white px-4 py-2.5 text-[13px] font-medium text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700"
            >
              <Settings className="h-3.5 w-3.5" strokeWidth={2} />
              Settings
            </button>
          </div>
        </div>
      </section>

      {/* ── Everything below this line is unchanged ── */}

      <section className="rounded-[24px] border border-indigo-100 bg-[linear-gradient(180deg,#eef2ff_0%,#e6ebff_100%)] px-5 py-5 shadow-[0_16px_32px_rgba(79,70,229,0.08)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 ring-1 ring-indigo-200">
              <span className="text-[18px]">👑</span>
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight text-slate-950">
              You&apos;re on Free Plan
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-slate-600">
              Upgrade to Pro for unlimited access and advanced features.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex shrink-0 rounded-full bg-indigo-600 px-5 py-3 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
          >
            Upgrade
          </button>
        </div>
      </section>

      <ProfileSection title="Account" items={accountItems} />
      <ProfileAppearanceSection />
      <ProfileSection title="Study" items={studyItems} />

      <section className="overflow-hidden rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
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