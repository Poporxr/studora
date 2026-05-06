import Link from "next/link";
import {
  Banknote,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Layers3,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";

import {
  BillingInterval,
  PlanTier,
  SubscriptionStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminRowActions } from "../_components/AdminRowActions";

export const revalidate = 120;

const adminTablePageSize = 12;
const liveSubscriptionStatuses = [
  SubscriptionStatus.ACTIVE,
  SubscriptionStatus.TRIALING,
];

type SubscriptionFilterKey = "interval" | "plan" | "status" | "tier";
type SubscriptionFilters = Record<SubscriptionFilterKey, string | null> & {
  page: number;
  query: string | null;
};
type FilterOption = {
  label: string;
  value: string | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizePlanTier(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in PlanTier ? (normalized as PlanTier) : null;
}

function normalizeBillingInterval(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in BillingInterval
    ? (normalized as BillingInterval)
    : null;
}

function normalizeSubscriptionStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in SubscriptionStatus
    ? (normalized as SubscriptionStatus)
    : null;
}

function normalizePlanSlug(value: string | null | undefined) {
  return value?.trim() || null;
}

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

function formatCurrency(
  amountInCents: number,
  options?: Intl.NumberFormatOptions,
) {
  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: amountInCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
    ...options,
  }).format(amountInCents / 100);
}

function formatPercent(value: number, total: number) {
  if (total === 0) {
    return "0%";
  }

  return `${((value / total) * 100).toFixed(1)}%`;
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.username || user.email;
}

function getTierTone(tier: PlanTier) {
  if (tier === PlanTier.PREMIUM) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  if (tier === PlanTier.PRO) {
    return "border-violet-500/18 bg-violet-500/14 text-violet-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getStatusTone(status: SubscriptionStatus) {
  if (status === SubscriptionStatus.ACTIVE || status === SubscriptionStatus.TRIALING) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  if (status === SubscriptionStatus.PAST_DUE) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getIntervalLabel(interval: BillingInterval) {
  if (interval === BillingInterval.TERMLY) {
    return "Termly";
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

function subscriptionPageHref(filters: SubscriptionFilters, page: number) {
  const params = new URLSearchParams();

  if (filters.query) params.set("q", filters.query);
  if (filters.status) params.set("status", filters.status);
  if (filters.tier) params.set("tier", filters.tier);
  if (filters.interval) params.set("interval", filters.interval);
  if (filters.plan) params.set("plan", filters.plan);
  if (page > 1) params.set("page", page.toString());

  const query = params.toString();

  return query ? `/admin/subscriptions?${query}` : "/admin/subscriptions";
}

function subscriptionFilterHref(
  filters: SubscriptionFilters,
  key: SubscriptionFilterKey,
  value: string | null,
) {
  return subscriptionPageHref({ ...filters, [key]: value, page: 1 }, 1);
}

function getPaginationItems(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages]);

  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) {
    if (page >= 1 && page <= totalPages) {
      pages.add(page);
    }
  }

  const sortedPages = Array.from(pages).sort((a, b) => a - b);
  const items: Array<number | "..."> = [];

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1];

    if (previousPage && page - previousPage > 1) {
      items.push("...");
    }

    items.push(page);
  });

  return items;
}

function SelectFilter({
  filterKey,
  filters,
  label,
  options,
}: {
  filterKey: SubscriptionFilterKey;
  filters: SubscriptionFilters;
  label: string;
  options: FilterOption[];
}) {
  return (
    <details className="group relative">
      <summary className="inline-flex h-9 cursor-pointer list-none items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25 [&::-webkit-details-marker]:hidden">
        <span className="max-w-[150px] truncate">{label}</span>
        <ChevronDown
          size={13}
          className="shrink-0 text-slate-500 transition group-open:rotate-180"
        />
      </summary>

      <div className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] py-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
        {options.map((option) => {
          const isSelected = filters[filterKey] === option.value;

          return (
            <Link
              key={option.value ?? "all"}
              href={subscriptionFilterHref(filters, filterKey, option.value)}
              className={`block px-3 py-2 text-[12px] transition ${
                isSelected
                  ? "bg-indigo-500/12 text-indigo-200"
                  : "text-slate-300 hover:bg-white/[0.04] hover:text-slate-100"
              }`}
            >
              {option.label}
            </Link>
          );
        })}
      </div>
    </details>
  );
}

async function getPlansAndSubscriptionsPageData({
  interval,
  page,
  planSlug,
  searchQuery,
  status,
  tier,
}: {
  interval: string | null;
  page: number;
  planSlug: string | null;
  searchQuery: string | null;
  status: string | null;
  tier: string | null;
}) {
  const normalizedInterval = normalizeBillingInterval(interval);
  const normalizedPlanSlug = normalizePlanSlug(planSlug);
  const normalizedQuery = searchQuery?.trim() || null;
  const normalizedStatus = normalizeSubscriptionStatus(status);
  const normalizedTier = normalizePlanTier(tier);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminTablePageSize;
  const planWhere: Prisma.PlanWhereInput = {
    ...(normalizedTier ? { tier: normalizedTier } : {}),
    ...(normalizedInterval ? { interval: normalizedInterval } : {}),
    ...(normalizedPlanSlug ? { slug: normalizedPlanSlug } : {}),
  };
  const subscriptionWhere: Prisma.SubscriptionWhereInput = {
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(Object.keys(planWhere).length > 0 ? { plan: planWhere } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { providerCustomerId: { contains: normalizedQuery, mode: "insensitive" } },
            { providerSubscriptionId: { contains: normalizedQuery, mode: "insensitive" } },
            { user: { email: { contains: normalizedQuery, mode: "insensitive" } } },
            { user: { firstName: { contains: normalizedQuery, mode: "insensitive" } } },
            { user: { lastName: { contains: normalizedQuery, mode: "insensitive" } } },
            { plan: { name: { contains: normalizedQuery, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [
    plans,
    subscriptions,
    filteredSubscriptions,
    totalPlans,
    activePlans,
    totalSubscriptions,
    liveSubscriptions,
    pastDueSubscriptions,
    mrrSubscriptions,
  ] = await Promise.all([
    prisma.plan.findMany({
      orderBy: [{ isActive: "desc" }, { priceCents: "asc" }, { name: "asc" }],
      select: { name: true, slug: true },
    }),
    prisma.subscription.findMany({
      where: subscriptionWhere,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: adminTablePageSize,
      include: {
        plan: {
          select: {
            interval: true,
            name: true,
            priceCents: true,
            tier: true,
          },
        },
        user: {
          select: {
            email: true,
            firstName: true,
            id: true,
            lastName: true,
            username: true,
          },
        },
      },
    }),
    prisma.subscription.count({ where: subscriptionWhere }),
    prisma.plan.count(),
    prisma.plan.count({ where: { isActive: true } }),
    prisma.subscription.count(),
    prisma.subscription.count({
      where: { status: { in: liveSubscriptionStatuses } },
    }),
    prisma.subscription.count({ where: { status: SubscriptionStatus.PAST_DUE } }),
    prisma.subscription.findMany({
      where: { status: { in: liveSubscriptionStatuses } },
      select: { plan: { select: { interval: true, priceCents: true } } },
    }),
  ]);

  const monthlyRecurringRevenue = mrrSubscriptions.reduce(
    (total, subscription) =>
      total +
      getMonthlyEquivalent(subscription.plan.priceCents, subscription.plan.interval),
    0,
  );
  const filters: SubscriptionFilters = {
    interval: normalizedInterval,
    page: currentPage,
    plan: normalizedPlanSlug,
    query: normalizedQuery,
    status: normalizedStatus,
    tier: normalizedTier,
  };
  const pagination = {
    currentPage,
    hasNextPage: currentPage * adminTablePageSize < filteredSubscriptions,
    hasPreviousPage: currentPage > 1,
    totalPages: Math.max(1, Math.ceil(filteredSubscriptions / adminTablePageSize)),
  };
  const filterOptions = {
    intervals: [
      { label: "All Intervals", value: null },
      ...Object.values(BillingInterval).map((value) => ({
        label: getIntervalLabel(value),
        value,
      })),
    ] satisfies FilterOption[],
    plans: [
      { label: "All Plans", value: null },
      ...plans.map((plan) => ({ label: plan.name, value: plan.slug })),
    ] satisfies FilterOption[],
    statuses: [
      { label: "All Status", value: null },
      ...Object.values(SubscriptionStatus).map((value) => ({
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies FilterOption[],
    tiers: [
      { label: "All Tiers", value: null },
      ...Object.values(PlanTier).map((value) => ({
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies FilterOption[],
  };

  return {
    filterOptions,
    filters,
    pagination,
    stats: [
      {
        label: "Monthly Revenue",
        value: `N${formatCurrency(monthlyRecurringRevenue, {
          notation: "compact",
          maximumFractionDigits: 2,
        })}`,
        delta: formatNumber(liveSubscriptions),
        up: true,
        sub: "active subscriptions",
        icon: Banknote,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Plans",
        value: formatNumber(totalPlans),
        delta: formatPercent(activePlans, totalPlans),
        up: true,
        sub: "active catalog coverage",
        icon: Layers3,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Subscriptions",
        value: formatNumber(totalSubscriptions),
        delta: formatNumber(filteredSubscriptions),
        up: true,
        sub: "matching current view",
        icon: WalletCards,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Past Due",
        value: formatNumber(pastDueSubscriptions),
        delta: formatPercent(pastDueSubscriptions, totalSubscriptions),
        up: pastDueSubscriptions === 0,
        sub: "billing attention",
        icon: RefreshCw,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Live Rate",
        value: formatPercent(liveSubscriptions, totalSubscriptions),
        delta: formatNumber(liveSubscriptions),
        up: true,
        sub: "trialing and active",
        icon: Users,
        iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
      },
    ],
    subscriptionRows: subscriptions.map((subscription) => {
      const userName = formatUserName(subscription.user);

      return {
        billingWindow:
          subscription.currentPeriodEnd
            ? dateFormatter.format(subscription.currentPeriodEnd)
            : "Not set",
        customer: userName,
        email: subscription.user.email,
        id: subscription.id,
        interval: getIntervalLabel(subscription.plan.interval),
        plan: subscription.plan.name,
        price: subscription.plan.priceCents,
        providerRef: subscription.providerSubscriptionId ?? "Manual",
        startedAt: dateFormatter.format(subscription.startedAt),
        status: formatEnumLabel(subscription.status),
        statusTone: getStatusTone(subscription.status),
        tier: formatEnumLabel(subscription.plan.tier),
        tierTone: getTierTone(subscription.plan.tier),
        userId: subscription.user.id,
      };
    }),
  };
}

export default async function AdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    interval?: string | string[];
    page?: string | string[];
    plan?: string | string[];
    q?: string | string[];
    status?: string | string[];
    tier?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const { filterOptions, filters, pagination, stats, subscriptionRows } =
    await getPlansAndSubscriptionsPageData({
      interval: getSearchParamValue(query.interval),
      page: getSearchParamNumber(query.page),
      planSlug: getSearchParamValue(query.plan),
      searchQuery: getSearchParamValue(query.q),
      status: getSearchParamValue(query.status),
      tier: getSearchParamValue(query.tier),
    });
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );
  const selectedStatusLabel =
    filterOptions.statuses.find((option) => option.value === filters.status)
      ?.label ?? "All Status";
  const selectedTierLabel =
    filterOptions.tiers.find((option) => option.value === filters.tier)?.label ??
    "All Tiers";
  const selectedIntervalLabel =
    filterOptions.intervals.find((option) => option.value === filters.interval)
      ?.label ?? "All Intervals";
  const selectedPlanLabel =
    filterOptions.plans.find((option) => option.value === filters.plan)?.label ??
    "All Plans";

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Subscriptions
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Monitor recurring access, subscriber status, renewals, and billing health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export
          </button>
          <Link
            href="/admin/plans"
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
          >
            <WalletCards size={14} />
            View Plans
          </Link>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  {stat.label}
                </p>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                >
                  <stat.icon className="h-3 w-3" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                    stat.up
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {stat.up ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" />
                  )}
                  {stat.delta}
                </span>
              </div>

              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form
              action="/admin/subscriptions"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
              {filters.tier ? <input type="hidden" name="tier" value={filters.tier} /> : null}
              {filters.interval ? <input type="hidden" name="interval" value={filters.interval} /> : null}
              {filters.plan ? <input type="hidden" name="plan" value={filters.plan} /> : null}
              <button
                type="submit"
                className="shrink-0 text-slate-500 transition hover:text-slate-300"
                aria-label="Search subscriptions"
              >
                <Search size={15} />
              </button>
              <input
                name="q"
                defaultValue={filters.query ?? ""}
                placeholder="Search subscriber, email, plan..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <SelectFilter
                filterKey="status"
                filters={filters}
                label={selectedStatusLabel}
                options={filterOptions.statuses}
              />
              <SelectFilter
                filterKey="tier"
                filters={filters}
                label={selectedTierLabel}
                options={filterOptions.tiers}
              />
              <SelectFilter
                filterKey="interval"
                filters={filters}
                label={selectedIntervalLabel}
                options={filterOptions.intervals}
              />
              <SelectFilter
                filterKey="plan"
                filters={filters}
                label={selectedPlanLabel}
                options={filterOptions.plans}
              />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Subscriber
                </th>
                <th className="w-[20%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Plan
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Price
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[16%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Renews
                </th>
                <th className="w-[9%] border-b border-[#1a2238] py-3 pl-6 pr-5 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {subscriptionRows.length > 0 ? (
                subscriptionRows.map((subscription) => (
                  <tr
                    key={subscription.id}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="text-[12.5px] font-medium text-slate-100">
                        {subscription.customer}
                      </div>
                      <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                        {subscription.email}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="text-[12.5px] font-medium text-slate-100">
                        {subscription.plan}
                      </div>
                      <span
                        className={`mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${subscription.tierTone}`}
                      >
                        {subscription.tier}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="font-mono text-[12px] font-semibold text-slate-200">
                        N{formatCurrency(subscription.price)}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-500">
                        {subscription.interval}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${subscription.statusTone}`}
                      >
                        {subscription.status}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-1.5 text-[12px] text-slate-400">
                        <CalendarDays className="h-3 w-3 text-slate-600" />
                        {subscription.billingWindow}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-500">
                        Started {subscription.startedAt}
                      </div>
                    </td>
                    <td className="py-3.5 pl-6 pr-5">
                      <AdminRowActions
                        ariaLabel={`Open actions for ${subscription.customer}`}
                        actions={[
                          {
                            label: "View customer",
                            href: `/admin/users/${subscription.userId}`,
                          },
                          {
                            label: "View plan",
                            href: "/admin/plans",
                          },
                          {
                            label: "View payments",
                            href:
                              subscription.providerRef === "Manual"
                                ? `/admin/payments?q=${encodeURIComponent(subscription.email)}`
                                : `/admin/payments?q=${encodeURIComponent(subscription.providerRef)}`,
                          },
                          { label: "Send renewal reminder" },
                          { label: "Sync provider status" },
                          { label: "Cancel subscription", tone: "danger" },
                        ]}
                        menuWidth="w-52"
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-[12px] text-slate-500"
                  >
                    No subscriptions match those filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-2">
          <Link
            href={
              pagination.hasPreviousPage
                ? subscriptionPageHref(filters, pagination.currentPage - 1)
                : subscriptionPageHref(filters, pagination.currentPage)
            }
            aria-disabled={!pagination.hasPreviousPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasPreviousPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronLeft size={14} />
          </Link>
          {paginationItems.map((item, index) =>
            item === "..." ? (
              <span
                key={`gap-${index}`}
                className="inline-flex h-8 w-8 items-center justify-center text-[12px] font-medium text-slate-600"
              >
                ...
              </span>
            ) : (
              <Link
                key={item}
                href={subscriptionPageHref(filters, item)}
                aria-current={
                  item === pagination.currentPage ? "page" : undefined
                }
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] border px-2 text-[12px] font-medium transition ${
                  item === pagination.currentPage
                    ? "border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]"
                    : "border-[#25314d] bg-[#0b1120] text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                }`}
              >
                {item}
              </Link>
            ),
          )}
          <Link
            href={
              pagination.hasNextPage
                ? subscriptionPageHref(filters, pagination.currentPage + 1)
                : subscriptionPageHref(filters, pagination.currentPage)
            }
            aria-disabled={!pagination.hasNextPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasNextPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
