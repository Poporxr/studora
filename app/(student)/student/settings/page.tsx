import Link from "next/link";
import { ChevronRight, UserRound } from "lucide-react";

import { SubscriptionStatus } from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

import { StudentLogoutRow } from "../_components/student-logout-row";
import {
  accountItems,
  legalItems,
  studyItems,
} from "../_components/student-profile-page-data";
import { ThemeToggle } from "../_components/theme-toggle";

function ProfileRow({
  href,
  title,
  description,
  icon: Icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: typeof UserRound;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 px-4 py-4 transition first:rounded-t-[22px] last:rounded-b-[22px] hover:bg-[var(--student-surface-alt)]"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
        <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)]">
          {title}
        </h3>
        <p className="mt-0.5 text-[13px] leading-5 text-[var(--student-text-muted)]">
          {description}
        </p>
      </div>

      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)]">
        <ChevronRight className="h-4 w-4" />
      </div>
    </Link>
  );
}

function SettingsSection({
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
      <div className="divide-y divide-[var(--student-border)] overflow-hidden rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">
        {items.map((item) => (
          <ProfileRow key={item.title} {...item} />
        ))}
      </div>
    </section>
  );
}

function AppearanceSection() {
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

async function getPlanLabel(userId: string) {
  const subscription = await prisma.subscription.findFirst({
    where: {
      userId,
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
  });

  return {
    name: subscription?.plan.name ?? "Free Plan",
    tier: subscription?.plan.tier ?? "FREE",
    isTrialing: subscription?.status === SubscriptionStatus.TRIALING,
  };
}

export default async function SettingsPage() {
  const user = await requireStudentUser();
  const plan = await getPlanLabel(user.id);
  const planLabel = plan.isTrialing ? `${plan.name} Trial` : plan.name;

  return (
    <div className="space-y-7 pb-4 sm:space-y-8">
      <section className="space-y-2">
        <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
          Account
        </span>
        <h1 className="text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
          Settings
        </h1>
        <p className="max-w-[42rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
          Manage your profile, account security, appearance, clipped items, and
          study activity.
        </p>
      </section>

      <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,rgba(29,155,240,0.10)_100%)] px-5 py-5 shadow-[0_16px_32px_rgba(29,155,240,0.08)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
              You&apos;re on {planLabel}
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              {plan.tier === "FREE"
                ? "Upgrade to Pro for unlimited access and advanced features."
                : "Your study workspace has access to the features included in this plan."}
            </p>
          </div>
          <button
            type="button"
            className="inline-flex shrink-0 rounded-full bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
          >
            Upgrade
          </button>
        </div>
      </section>

      <SettingsSection title="Account" items={accountItems} />
      <AppearanceSection />
      <SettingsSection title="Study" items={studyItems} />
      <SettingsSection title="Policies" items={legalItems} />

      <section className="overflow-hidden rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">
        <StudentLogoutRow />
      </section>
    </div>
  );
}
