import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Layers3,
  PencilLine,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";

import {
  BillingInterval,
  PaymentStatus,
  PlanTier,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";

export const revalidate = 120;

const liveSubscriptionStatuses = [
  SubscriptionStatus.ACTIVE,
  SubscriptionStatus.TRIALING,
];

const fallbackFeatures = [
  "Verified resources access",
  "Saved tool sessions",
  "Priority support",
];

const featureDescriptions = [
  "Unlock the core resources and admin-controlled access included in this plan.",
  "Keep subscriber workflows consistent across renewals and billing periods.",
  "Give paying users a clearer upgrade path and stronger support coverage.",
  "Track usage, limits, and plan value from the admin billing workspace.",
];

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

type PlanDetailPageData = NonNullable<
  Awaited<ReturnType<typeof getPlanDetailPageData>>
>;

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatCurrency(amountInCents: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    currency,
    maximumFractionDigits: amountInCents % 100 === 0 ? 0 : 2,
    minimumFractionDigits: amountInCents % 100 === 0 ? 0 : 2,
    style: "currency",
  }).format(amountInCents / 100);
}

function formatShortCurrency(amountInCents: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    currency,
    maximumFractionDigits: 1,
    notation: "compact",
    style: "currency",
  }).format(amountInCents / 100);
}

function formatDate(value: Date | null | undefined) {
  return value ? dateFormatter.format(value) : "Not scheduled";
}

function formatInterval(interval: BillingInterval) {
  if (interval === BillingInterval.TERMLY) {
    return "Termly";
  }

  if (interval === BillingInterval.ONE_TIME) {
    return "One-time";
  }

  return formatEnumLabel(interval);
}

function getMonthlyEquivalent(amountInCents: number, interval: BillingInterval) {
  if (interval === BillingInterval.MONTHLY) {
    return amountInCents;
  }

  if (interval === BillingInterval.YEARLY) {
    return Math.round(amountInCents / 12);
  }

  if (interval === BillingInterval.TERMLY) {
    return Math.round(amountInCents / 4);
  }

  return 0;
}

function getTierTone(tier: PlanTier) {
  if (tier === PlanTier.PREMIUM) {
    return {
      badge: "border-amber-500/18 bg-amber-500/14 text-amber-200",
      icon: "border-amber-500/24 bg-amber-500/12 text-amber-200",
      panel:
        "border-amber-500/24 bg-[radial-gradient(circle_at_top_left,rgba(245,158,11,0.18),transparent_34%),linear-gradient(180deg,#111d35_0%,#0d1326_100%)]",
    };
  }

  if (tier === PlanTier.PRO) {
    return {
      badge: "border-violet-500/18 bg-violet-500/14 text-violet-200",
      icon: "border-violet-500/24 bg-violet-500/12 text-violet-200",
      panel:
        "border-violet-500/24 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.18),transparent_34%),linear-gradient(180deg,#111d35_0%,#0d1326_100%)]",
    };
  }

  return {
    badge: "border-slate-500/18 bg-slate-500/10 text-slate-300",
    icon: "border-sky-500/24 bg-sky-500/12 text-sky-200",
    panel:
      "border-sky-500/18 bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.14),transparent_34%),linear-gradient(180deg,#111d35_0%,#0d1326_100%)]",
  };
}

function normalizeFeatureTitle(item: unknown) {
  if (typeof item === "string") {
    return item;
  }

  if (item && typeof item === "object") {
    const record = item as Record<string, unknown>;
    const title = record.title ?? record.name ?? record.label;

    if (typeof title === "string") {
      return title;
    }
  }

  return null;
}

function normalizeFeatures(value: unknown) {
  const source =
    Array.isArray(value)
      ? value
      : value && typeof value === "object" && Array.isArray((value as { items?: unknown }).items)
        ? ((value as { items: unknown[] }).items)
        : fallbackFeatures;

  const features = source
    .map(normalizeFeatureTitle)
    .filter((item): item is string => Boolean(item?.trim()))
    .map((title, index) => ({
      description: featureDescriptions[index % featureDescriptions.length],
      title,
    }));

  return features.length > 0
    ? features
    : fallbackFeatures.map((title, index) => ({
        description: featureDescriptions[index],
        title,
      }));
}

function formatLimitLabel(value: string) {
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function normalizeToolLimits(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [];
  }

  return Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => ["number", "string", "boolean"].includes(typeof item))
    .map(([key, item]) => ({
      label: formatLimitLabel(key),
      value: typeof item === "boolean" ? (item ? "Enabled" : "Disabled") : String(item),
    }));
}

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function resolveTab(value: string | string[] | undefined) {
  return getSearchParamValue(value) === "features" ? "features" : "overview";
}

function percent(value: number, total: number) {
  if (total === 0) {
    return "0%";
  }

  return `${Math.round((value / total) * 100)}%`;
}

async function getPlanDetailPageData(slug: string) {
  const normalizedSlug = slug.trim().toLowerCase();
  const plan = await prisma.plan.findUnique({
    where: { slug: normalizedSlug },
    include: {
      _count: { select: { payments: true, subscriptions: true } },
    },
  });

  if (!plan) {
    return null;
  }

  const [
    activeSubscribers,
    trialSubscribers,
    pastDueSubscribers,
    canceledSubscribers,
    revenueAggregate,
    successfulPayments,
    nextRenewal,
    lastPayment,
  ] = await Promise.all([
    prisma.subscription.count({
      where: { planId: plan.id, status: SubscriptionStatus.ACTIVE },
    }),
    prisma.subscription.count({
      where: { planId: plan.id, status: SubscriptionStatus.TRIALING },
    }),
    prisma.subscription.count({
      where: { planId: plan.id, status: SubscriptionStatus.PAST_DUE },
    }),
    prisma.subscription.count({
      where: { planId: plan.id, status: SubscriptionStatus.CANCELED },
    }),
    prisma.payment.aggregate({
      where: { planId: plan.id, status: PaymentStatus.SUCCESSFUL },
      _sum: { amountCents: true },
    }),
    prisma.payment.count({
      where: { planId: plan.id, status: PaymentStatus.SUCCESSFUL },
    }),
    prisma.subscription.findFirst({
      where: {
        currentPeriodEnd: { not: null },
        planId: plan.id,
        status: { in: liveSubscriptionStatuses },
      },
      orderBy: { currentPeriodEnd: "asc" },
      select: { currentPeriodEnd: true },
    }),
    prisma.payment.findFirst({
      where: { planId: plan.id },
      orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
      select: { createdAt: true, paidAt: true, reference: true, status: true },
    }),
  ]);

  const totalRevenue = revenueAggregate._sum.amountCents ?? 0;
  const liveSubscribers = activeSubscribers + trialSubscribers;
  const features = normalizeFeatures(plan.features);
  const toolLimits = normalizeToolLimits(plan.toolLimits);

  return {
    plan: {
      createdAt: plan.createdAt,
      currency: plan.currency,
      features,
      id: plan.id,
      interval: plan.interval,
      intervalLabel: formatInterval(plan.interval),
      isActive: plan.isActive,
      name: plan.name,
      price: plan.priceCents,
      providerPriceId: plan.providerPriceId,
      slug: plan.slug,
      tier: plan.tier,
      tierLabel: formatEnumLabel(plan.tier),
      toolLimits,
      updatedAt: plan.updatedAt,
    },
    summary: {
      activeSubscribers,
      canceledSubscribers,
      lastPayment,
      liveSubscribers,
      monthlyEquivalent: getMonthlyEquivalent(plan.priceCents, plan.interval),
      nextRenewal: nextRenewal?.currentPeriodEnd ?? null,
      pastDueSubscribers,
      successfulPayments,
      totalPayments: plan._count.payments,
      totalRevenue,
      totalSubscriptions: plan._count.subscriptions,
      trialSubscribers,
    },
  };
}

function StatusChip({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[11px] font-semibold ${
        isActive
          ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
          : "border-slate-500/18 bg-slate-500/10 text-slate-300"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

function HeroFact({
  icon: Icon,
  label,
  mono,
  value,
}: {
  icon: LucideIcon;
  label: string;
  mono?: boolean;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-[11px] border border-[#1a2238] bg-[#080d1d]/55 px-3 py-2.5">
      <span className="inline-flex items-center gap-2 text-[10.5px] font-medium text-slate-500">
        <Icon className="h-3.5 w-3.5 text-slate-500" />
        {label}
      </span>
      <span
        className={`mt-1 block truncate text-[12px] font-semibold text-slate-100 ${
          mono ? "font-mono text-[11px]" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  sub,
  value,
}: {
  icon: LucideIcon;
  label: string;
  sub: string;
  value: string;
}) {
  return (
    <article className="rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 shadow-[0_10px_24px_rgba(0,0,0,0.14)]">
      <div className="flex items-start justify-between gap-2">
        <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
          {label}
        </p>
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-violet-500/18 bg-violet-500/10 text-violet-300">
          <Icon className="h-3 w-3" strokeWidth={2} />
        </div>
      </div>
      <h3 className="mt-2.5 text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
        {value}
      </h3>
      <p className="mt-1 text-[10.5px] text-slate-500">{sub}</p>
    </article>
  );
}

function SectionCard({
  children,
  description,
  icon: Icon,
  title,
}: {
  children: React.ReactNode;
  description?: string;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] shadow-[0_10px_24px_rgba(0,0,0,0.14)]">
      <div className="flex items-start justify-between gap-3 border-b border-[#1a2238] px-3.5 py-3">
        <div>
          <h2 className="text-[13px] font-bold text-slate-50">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-[11.5px] text-slate-500">{description}</p>
          ) : null}
        </div>
        <Icon className="h-4 w-4 shrink-0 text-slate-500" />
      </div>
      {children}
    </section>
  );
}

function Tabs({
  activeTab,
  slug,
}: {
  activeTab: "overview" | "features";
  slug: string;
}) {
  const tabs = [
    { href: `/admin/plans/${slug}`, label: "Overview", value: "overview" },
    {
      href: `/admin/plans/${slug}?tab=features`,
      label: "Features",
      value: "features",
    },
  ] as const;

  return (
    <div className="border-b border-[#1a2238]">
      <div className="flex gap-6 overflow-x-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={tab.href}
            aria-current={activeTab === tab.value ? "page" : undefined}
            className={`relative py-3 text-[13px] font-semibold transition ${
              activeTab === tab.value
                ? "text-emerald-300"
                : "text-slate-400 hover:text-slate-100"
            }`}
          >
            {tab.label}
            {activeTab === tab.value ? (
              <span className="absolute inset-x-0 -bottom-px h-px rounded-full bg-emerald-400" />
            ) : null}
          </Link>
        ))}
      </div>
    </div>
  );
}

function OverviewPanel({ data }: { data: PlanDetailPageData }) {
  const { plan, summary } = data;
  const previewFeatures = plan.features.slice(0, 3);
  const usageRows = [
    {
      icon: Users,
      label: "Live Subscribers",
      progress: percent(summary.liveSubscribers, Math.max(summary.totalSubscriptions, 1)),
      value: `${formatNumber(summary.liveSubscribers)} / ${formatNumber(
        Math.max(summary.totalSubscriptions, 1),
      )}`,
    },
    {
      icon: ReceiptText,
      label: "Successful Payments",
      progress: percent(summary.successfulPayments, Math.max(summary.totalPayments, 1)),
      value: `${formatNumber(summary.successfulPayments)} / ${formatNumber(
        Math.max(summary.totalPayments, 1),
      )}`,
    },
    {
      icon: TrendingUp,
      label: "Active Share",
      progress: percent(summary.activeSubscribers, Math.max(summary.totalSubscriptions, 1)),
      value: percent(summary.activeSubscribers, Math.max(summary.totalSubscriptions, 1)),
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_390px]">
      <div className="space-y-3">
        <SectionCard
          title="Plan Features"
          description="Everything included in this plan."
          icon={BadgeCheck}
        >
          <div className="space-y-2.5 p-3.5">
            {previewFeatures.map((feature, index) => (
              <div
                key={feature.title}
                className="grid grid-cols-[40px_1fr_22px] items-center gap-3 rounded-[12px] border border-transparent p-1 transition hover:border-[#25314d] hover:bg-[#10172b]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-[11px] border border-emerald-500/14 bg-emerald-500/10 text-emerald-300">
                  {index === 0 ? (
                    <ShieldCheck className="h-[18px] w-[18px]" />
                  ) : index === 1 ? (
                    <Users className="h-[18px] w-[18px]" />
                  ) : (
                    <Sparkles className="h-[18px] w-[18px]" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-[12.5px] font-semibold text-slate-100">
                    {feature.title}
                  </h3>
                  <p className="mt-0.5 text-[11.5px] leading-5 text-slate-500">
                    {feature.description}
                  </p>
                </div>
                <CheckCircle2 className="h-[18px] w-[18px] text-emerald-300" />
              </div>
            ))}

            <Link
              href={`/admin/plans/${plan.slug}?tab=features`}
              className="inline-flex items-center gap-2 pt-1 text-[12px] font-semibold text-emerald-300 transition hover:text-emerald-200"
            >
              View all features
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </SectionCard>

        <SectionCard
          title="Plan Description"
          description="Pricing and access policy summary for admins."
          icon={CreditCard}
        >
          <div className="p-3.5 text-[12px] leading-6 text-slate-400">
            <p>
              {plan.name} is a {plan.tierLabel.toLowerCase()} subscription plan
              billed {plan.intervalLabel.toLowerCase()} at{" "}
              <span className="font-semibold text-slate-100">
                {formatCurrency(plan.price, plan.currency)}
              </span>
              . It currently has{" "}
              <span className="font-semibold text-slate-100">
                {formatNumber(summary.liveSubscribers)}
              </span>{" "}
              live subscriber
              {summary.liveSubscribers === 1 ? "" : "s"} and has generated{" "}
              <span className="font-semibold text-slate-100">
                {formatCurrency(summary.totalRevenue, plan.currency)}
              </span>{" "}
              in successful payments.
            </p>
          </div>
        </SectionCard>
      </div>

      <aside className="space-y-3">
        <SectionCard
          title="Usage Summary"
          description="Plan activity at a glance."
          icon={TrendingUp}
        >
          <div className="space-y-3.5 p-3.5">
            {usageRows.map((row) => (
              <div key={row.label} className="grid grid-cols-[38px_1fr] gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-emerald-500/14 bg-emerald-500/10 text-emerald-300">
                  <row.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11.5px] font-semibold text-slate-200">
                      {row.label}
                    </p>
                    <p className="text-[11.5px] font-semibold text-slate-100">
                      {row.value}
                    </p>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#1a2238]">
                    <div
                      className="h-full rounded-full bg-emerald-400"
                      style={{ width: row.progress }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Revenue Snapshot"
          description="Collected payments and monthly equivalent."
          icon={WalletCards}
        >
          <div className="divide-y divide-[#1a2238] px-3.5">
            {[
              ["Total Revenue", formatCurrency(summary.totalRevenue, plan.currency)],
              [
                "Monthly Equivalent",
                formatCurrency(summary.monthlyEquivalent, plan.currency),
              ],
              ["Payments", formatNumber(summary.successfulPayments)],
              [
                "Last Payment",
                summary.lastPayment
                  ? formatDate(summary.lastPayment.paidAt ?? summary.lastPayment.createdAt)
                  : "No payments yet",
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 py-2.5 text-[11.5px]"
              >
                <span className="text-slate-400">{label}</span>
                <span className="text-right font-semibold text-slate-100">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </aside>
    </div>
  );
}

function FeaturesPanel({ data }: { data: PlanDetailPageData }) {
  const { plan } = data;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_390px]">
      <SectionCard
        title="Included Features"
        description="The full benefit set configured for this plan."
        icon={BadgeCheck}
      >
        <div className="grid gap-2.5 p-3.5">
          {plan.features.map((feature, index) => (
            <article
              key={`${feature.title}-${index}`}
              className="grid gap-3 rounded-[13px] border border-[#1f2942] bg-[#111935] p-3 sm:grid-cols-[40px_1fr_24px] sm:items-center"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-[11px] border border-emerald-500/14 bg-emerald-500/10 text-emerald-300">
                {index % 3 === 0 ? (
                  <ShieldCheck className="h-[18px] w-[18px]" />
                ) : index % 3 === 1 ? (
                  <Sparkles className="h-[18px] w-[18px]" />
                ) : (
                  <Download className="h-[18px] w-[18px]" />
                )}
              </div>
              <div>
                <h3 className="text-[12.5px] font-semibold text-slate-100">
                  {feature.title}
                </h3>
                <p className="mt-0.5 text-[11.5px] leading-5 text-slate-500">
                  {feature.description}
                </p>
              </div>
              <CheckCircle2 className="h-[18px] w-[18px] text-emerald-300" />
            </article>
          ))}
        </div>
      </SectionCard>

      <aside className="space-y-3">
        <SectionCard
          title="Tool Limits"
          description="Technical limits attached to this plan."
          icon={Layers3}
        >
          <div className="divide-y divide-[#1a2238] px-3.5">
            {plan.toolLimits.length > 0 ? (
              plan.toolLimits.map((limit) => (
                <div
                  key={limit.label}
                  className="flex items-center justify-between gap-4 py-2.5 text-[11.5px]"
                >
                  <span className="text-slate-400">{limit.label}</span>
                  <span className="font-semibold text-slate-100">
                    {limit.value}
                  </span>
                </div>
              ))
            ) : (
              <p className="py-4 text-[11.5px] leading-5 text-slate-500">
                No explicit tool limits have been configured for this plan.
              </p>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Plan Metadata"
          description="Identifiers and provider references."
          icon={Copy}
        >
          <div className="divide-y divide-[#1a2238] px-3.5">
            {[
              ["Slug", plan.slug],
              ["Plan ID", plan.id],
              ["Provider Price", plan.providerPriceId ?? "Not connected"],
              ["Updated", formatDate(plan.updatedAt)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 py-2.5 text-[11.5px]"
              >
                <span className="text-slate-400">{label}</span>
                <span className="max-w-[62%] truncate text-right font-mono text-[11px] text-slate-100">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </aside>
    </div>
  );
}

export default async function AdminPlanDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const data = await getPlanDetailPageData(slug);

  if (!data) {
    notFound();
  }

  const activeTab = resolveTab(query.tab);
  const { plan, summary } = data;
  const tierTone = getTierTone(plan.tier);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <AdminBackButton
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
        >
          Back to plans
        </AdminBackButton>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/admin/subscriptions?plan=${plan.slug}`}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
          >
            <Users size={14} />
            View Subscribers
          </Link>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <PencilLine size={14} />
            Manage Plan
          </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-[18px] border border-[#1c2740] bg-[linear-gradient(180deg,rgba(16,23,43,0.52)_0%,rgba(13,19,38,0.18)_100%)] px-1 py-1">
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_440px] xl:items-stretch">
          <div className="min-w-0 px-3 py-3">
            <div className="min-w-0">
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${tierTone.badge}`}
              >
                {plan.tierLabel}
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <h1 className="text-[25px] font-semibold leading-none tracking-[-0.05em] text-slate-50 sm:text-[30px]">
                  {plan.name}
                </h1>
                <StatusChip isActive={plan.isActive} />
              </div>
              <p className="mt-2 max-w-2xl text-[12.5px] leading-5 text-slate-400">
                Manage pricing, plan access, feature coverage, and billing health
                for this subscription tier.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[12px] text-slate-300">
                <span className="text-[16px] font-semibold tracking-[-0.04em] text-slate-50">
                  {formatCurrency(plan.price, plan.currency)}
                </span>
                <span className="h-1 w-1 rounded-full bg-slate-600" />
                <span>{plan.intervalLabel}</span>
                <span className="h-1 w-1 rounded-full bg-slate-600" />
                <span>{plan.currency}</span>
              </div>
            </div>
          </div>

          <aside className="border-t border-[#1a2238] bg-[#0b1120]/42 p-3 xl:border-l xl:border-t-0">
            <div className="grid gap-2 sm:grid-cols-2">
              <HeroFact
                icon={CalendarDays}
                label="Billing Cycle"
                value={plan.intervalLabel}
              />
              <HeroFact
                icon={CalendarDays}
                label="Next Renewal"
                value={formatDate(summary.nextRenewal)}
              />
              <HeroFact
                icon={Users}
                label="Live Members"
                value={formatNumber(summary.liveSubscribers)}
              />
              <HeroFact icon={Copy} label="Plan ID" mono value={plan.id} />
            </div>

            <button className="mt-2 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-emerald-400/35 bg-emerald-400/10 text-[12.5px] font-semibold text-emerald-200 transition hover:bg-emerald-400/14">
              <PencilLine className="h-4 w-4" />
              Manage Plan
            </button>
          </aside>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Users}
          label="Subscribers"
          value={formatNumber(summary.totalSubscriptions)}
          sub={`${formatNumber(summary.liveSubscribers)} live accounts`}
        />
        <MetricCard
          icon={WalletCards}
          label="Revenue"
          value={formatShortCurrency(summary.totalRevenue, plan.currency)}
          sub={`${formatNumber(summary.successfulPayments)} successful payments`}
        />
        <MetricCard
          icon={CreditCard}
          label="Monthly Value"
          value={formatShortCurrency(summary.monthlyEquivalent, plan.currency)}
          sub="normalized recurring value"
        />
        <MetricCard
          icon={ReceiptText}
          label="Billing Health"
          value={percent(summary.activeSubscribers, summary.totalSubscriptions)}
          sub={`${formatNumber(summary.pastDueSubscribers)} past due accounts`}
        />
      </section>

      <Tabs activeTab={activeTab} slug={plan.slug} />

      {activeTab === "features" ? (
        <FeaturesPanel data={data} />
      ) : (
        <OverviewPanel data={data} />
      )}
    </div>
  );
}
