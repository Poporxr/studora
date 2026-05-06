import Link from "next/link";
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Layers3,
  Plus,
  TrendingDown,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";

import {
  BillingInterval,
  PlanTier,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminRowActions } from "../_components/AdminRowActions";

export const revalidate = 120;

const plansPageSize = 6;
const liveSubscriptionStatuses = [
  SubscriptionStatus.ACTIVE,
  SubscriptionStatus.TRIALING,
];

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

function getTierTone(tier: PlanTier) {
  if (tier === PlanTier.PREMIUM) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  if (tier === PlanTier.PRO) {
    return "border-violet-500/18 bg-violet-500/14 text-violet-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getPlanStatusTone(isActive: boolean) {
  return isActive
    ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
    : "border-slate-500/18 bg-slate-500/10 text-slate-300";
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

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function plansPageHref(page: number) {
  return page > 1 ? `/admin/plans?page=${page}` : "/admin/plans";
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

async function getAdminPlansPageData({ page }: { page: number }) {
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * plansPageSize;
  const [
    plans,
    activeSubscriptionGroups,
    totalPlans,
    activePlans,
    freePlans,
    liveSubscriptions,
    mrrSubscriptions,
  ] = await Promise.all([
    prisma.plan.findMany({
      orderBy: [{ isActive: "desc" }, { priceCents: "asc" }, { name: "asc" }],
      skip,
      take: plansPageSize,
      include: {
        _count: { select: { payments: true, subscriptions: true } },
      },
    }),
    prisma.subscription.groupBy({
      by: ["planId"],
      where: { status: { in: liveSubscriptionStatuses } },
      _count: { _all: true },
    }),
    prisma.plan.count(),
    prisma.plan.count({ where: { isActive: true } }),
    prisma.plan.count({ where: { tier: PlanTier.FREE } }),
    prisma.subscription.count({
      where: { status: { in: liveSubscriptionStatuses } },
    }),
    prisma.subscription.findMany({
      where: { status: { in: liveSubscriptionStatuses } },
      select: { plan: { select: { interval: true, priceCents: true } } },
    }),
  ]);

  const activeSubscriptionCountByPlan = new Map(
    activeSubscriptionGroups.map((group) => [group.planId, group._count._all]),
  );
  const monthlyRecurringRevenue = mrrSubscriptions.reduce(
    (total, subscription) =>
      total +
      getMonthlyEquivalent(subscription.plan.priceCents, subscription.plan.interval),
    0,
  );
  const paidPlans = totalPlans - freePlans;

  return {
    pagination: {
      currentPage,
      hasNextPage: currentPage * plansPageSize < totalPlans,
      hasPreviousPage: currentPage > 1,
      totalPages: Math.max(1, Math.ceil(totalPlans / plansPageSize)),
    },
    planRows: plans.map((plan) => ({
      activeSubscribers: activeSubscriptionCountByPlan.get(plan.id) ?? 0,
      interval: getIntervalLabel(plan.interval),
      isActive: plan.isActive,
      name: plan.name,
      paymentCount: plan._count.payments,
      price: plan.priceCents,
      slug: plan.slug,
      statusTone: getPlanStatusTone(plan.isActive),
      subscriberCount: plan._count.subscriptions,
      tier: formatEnumLabel(plan.tier),
      tierTone: getTierTone(plan.tier),
    })),
    stats: [
      {
        label: "Monthly Revenue",
        value: `N${formatCurrency(monthlyRecurringRevenue, {
          notation: "compact",
          maximumFractionDigits: 2,
        })}`,
        delta: formatNumber(liveSubscriptions),
        up: true,
        sub: "from live plans",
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
        label: "Paid Plans",
        value: formatNumber(paidPlans),
        delta: formatPercent(paidPlans, totalPlans),
        up: true,
        sub: "monetized tiers",
        icon: WalletCards,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Free Plans",
        value: formatNumber(freePlans),
        delta: formatPercent(freePlans, totalPlans),
        up: true,
        sub: "entry access",
        icon: Users,
        iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
      },
    ],
  };
}

export default async function AdminPlansPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const query = await searchParams;
  const { pagination, planRows, stats } = await getAdminPlansPageData({
    page: getSearchParamNumber(query.page),
  });
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Plans
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage the billing catalog, pricing tiers, intervals, and plan usage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Plans
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            New Plan
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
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

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center justify-between border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div>
            <h2 className="text-[13px] font-semibold text-slate-100">
              Plan Catalog
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Pricing, billing intervals, subscriber counts, and payment usage.
            </p>
          </div>
          <CreditCard className="h-4 w-4 text-slate-500" />
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Plan
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Tier
                </th>
                <th className="w-[15%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Price
                </th>
                <th className="w-[18%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Usage
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[8%] border-b border-[#1a2238] py-3 pl-6 pr-5 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {planRows.map((plan) => (
                <tr
                  key={plan.slug}
                  className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <div className="text-[12.5px] font-medium text-slate-100">
                      {plan.name}
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-slate-500">
                      {plan.slug}
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${plan.tierTone}`}
                    >
                      {plan.tier}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="font-mono text-[12px] font-semibold text-slate-200">
                      N{formatCurrency(plan.price)}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-slate-500">
                      {plan.interval}
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="font-mono text-[12px] font-semibold text-slate-200">
                      {formatNumber(plan.activeSubscribers)}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-slate-500">
                      {formatNumber(plan.subscriberCount)} total
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${plan.statusTone}`}
                    >
                      {plan.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="py-3.5 pl-6 pr-5">
                    <AdminRowActions
                      ariaLabel={`Open actions for ${plan.name}`}
                      actions={[
                        {
                          label: "View subscribers",
                          href: `/admin/subscriptions?plan=${plan.slug}`,
                        },
                        {
                          label: "View payments",
                          href: `/admin/payments?plan=${plan.slug}`,
                        },
                        { label: "Edit plan" },
                        { label: "Duplicate plan" },
                        {
                          label: plan.isActive ? "Disable plan" : "Enable plan",
                          tone: plan.isActive ? "danger" : "default",
                        },
                      ]}
                      menuWidth="w-48"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-2">
          <Link
            href={
              pagination.hasPreviousPage
                ? plansPageHref(pagination.currentPage - 1)
                : plansPageHref(pagination.currentPage)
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
                href={plansPageHref(item)}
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
                ? plansPageHref(pagination.currentPage + 1)
                : plansPageHref(pagination.currentPage)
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
