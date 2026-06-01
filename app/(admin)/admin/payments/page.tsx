import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  Banknote,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  ReceiptText,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";

import {
  PaymentMethod,
  PaymentStatus,
  SubscriptionStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { AdminPaymentRowActions } from "../_components/payments/AdminPaymentRowActions";
import { AdminUsersSelectFilter } from "../_components/users/AdminUsersSelectFilter";

export const revalidate = 120;

const adminTablePageSize = 12;
const paidStatuses = [PaymentStatus.SUCCESSFUL, PaymentStatus.REFUNDED];

type PaymentFilterKey = "method" | "period" | "plan" | "status";
type PaymentFilters = Record<PaymentFilterKey, string | null> & {
  page: number;
  query: string | null;
};
type PaymentFilterOption = {
  label: string;
  value: string | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizePaymentStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in PaymentStatus
    ? (normalized as PaymentStatus)
    : null;
}

function normalizePaymentMethod(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in PaymentMethod
    ? (normalized as PaymentMethod)
    : null;
}

function normalizePeriod(value: string | null | undefined) {
  return value === "month" || value === "30d" ? value : null;
}

function formatEnumLabel(value: string) {
  if (value === PaymentStatus.SUCCESSFUL) {
    return "Paid";
  }

  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatPercent(value: number, total: number) {
  if (total === 0) {
    return "0%";
  }

  return `${((value / total) * 100).toFixed(1)}%`;
}

function formatCurrency(
  amountInCents: number,
  options?: Intl.NumberFormatOptions,
) {
  const amount = amountInCents / 100;

  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: amountInCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
    ...options,
  }).format(amount);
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

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getAvatarTone(index: number) {
  const tones = [
    "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
    "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
    "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
    "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
    "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
    "bg-[linear-gradient(135deg,#fde68a,#60a5fa)] text-slate-900",
  ];

  return tones[index % tones.length];
}

function getStatusTone(status: PaymentStatus) {
  if (status === PaymentStatus.SUCCESSFUL) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  if (status === PaymentStatus.PENDING) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  if (status === PaymentStatus.REFUNDED || status === PaymentStatus.CANCELED) {
    return "border-slate-500/18 bg-slate-500/10 text-slate-300";
  }

  return "border-rose-500/18 bg-rose-500/14 text-rose-200";
}

function getPlanTone(index: number) {
  const tones = [
    "border-violet-500/18 bg-violet-500/14 text-violet-200",
    "border-blue-500/18 bg-blue-500/14 text-blue-200",
    "border-amber-500/18 bg-amber-500/14 text-amber-200",
    "border-sky-500/18 bg-sky-500/14 text-sky-200",
  ];

  return tones[index % tones.length];
}

function getPeriodStart(period: string | null) {
  if (period === "30d") {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date;
  }

  if (period === "month") {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  return null;
}

function paymentPageHref(filters: PaymentFilters, page: number) {
  const params = new URLSearchParams();

  if (filters.query) params.set("q", filters.query);
  if (filters.status) params.set("status", filters.status);
  if (filters.plan) params.set("plan", filters.plan);
  if (filters.method) params.set("method", filters.method);
  if (filters.period) params.set("period", filters.period);
  if (page > 1) params.set("page", page.toString());

  const query = params.toString();

  return query ? `/admin/payments?${query}` : "/admin/payments";
}

function paymentFilterHref(
  filters: PaymentFilters,
  key: PaymentFilterKey,
  value: string | null,
) {
  return paymentPageHref({ ...filters, [key]: value, page: 1 }, 1);
}

function getPaginationItems(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages]);

  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) {
    if (page >= 1 && page <= totalPages) pages.add(page);
  }

  const sortedPages = Array.from(pages).sort((a, b) => a - b);
  const items: Array<number | "..."> = [];

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1];
    if (previousPage && page - previousPage > 1) items.push("...");
    items.push(page);
  });

  return items;
}

async function getAdminPaymentsPageData({
  method,
  page,
  period,
  planSlug,
  searchQuery,
  status,
}: {
  method: string | null;
  page: number;
  period: string | null;
  planSlug: string | null;
  searchQuery: string | null;
  status: string | null;
}) {
  const normalizedMethod = normalizePaymentMethod(method);
  const normalizedPeriod = normalizePeriod(period);
  const normalizedQuery = searchQuery?.trim() || null;
  const normalizedStatus = normalizePaymentStatus(status);
  const normalizedPlanSlug = planSlug?.trim() || null;
  const periodStart = getPeriodStart(normalizedPeriod);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminTablePageSize;
  const paymentWhere: Prisma.PaymentWhereInput = {
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedMethod ? { method: normalizedMethod } : {}),
    ...(normalizedPlanSlug ? { plan: { slug: normalizedPlanSlug } } : {}),
    ...(periodStart ? { createdAt: { gte: periodStart } } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { reference: { contains: normalizedQuery, mode: "insensitive" } },
            { providerRef: { contains: normalizedQuery, mode: "insensitive" } },
            { description: { contains: normalizedQuery, mode: "insensitive" } },
            { invoice: { invoiceNo: { contains: normalizedQuery, mode: "insensitive" } } },
            { plan: { name: { contains: normalizedQuery, mode: "insensitive" } } },
            { user: { email: { contains: normalizedQuery, mode: "insensitive" } } },
            { user: { firstName: { contains: normalizedQuery, mode: "insensitive" } } },
            { user: { lastName: { contains: normalizedQuery, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const paidWhere: Prisma.PaymentWhereInput = { status: { in: paidStatuses } };

  const [
    payments,
    filteredPayments,
    planOptions,
    grossRevenue,
    refundTotal,
    paidUsers,
    subscriptionCount,
    failedPayments,
    pendingSettlement,
  ] = await Promise.all([
    prisma.payment.findMany({
      where: paymentWhere,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: adminTablePageSize,
      include: {
        invoice: { select: { invoiceNo: true } },
        plan: { select: { name: true, slug: true } },
        user: {
          select: {
            email: true,
            firstName: true,
            id: true,
            imageUrl: true,
            lastName: true,
            username: true,
          },
        },
      },
    }),
    prisma.payment.count({ where: paymentWhere }),
    prisma.plan.findMany({
      where: { payments: { some: {} } },
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
    prisma.payment.aggregate({
      where: paidWhere,
      _sum: { amountCents: true },
    }),
    prisma.refund.aggregate({
      where: { status: PaymentStatus.REFUNDED },
      _sum: { amountCents: true },
    }),
    prisma.payment.groupBy({
      by: ["userId"],
      where: paidWhere,
    }),
    prisma.subscription.count({
      where: { status: SubscriptionStatus.ACTIVE },
    }),
    prisma.payment.count({ where: { status: PaymentStatus.FAILED } }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.PENDING },
      _sum: { amountCents: true },
    }),
  ]);

  const grossRevenueCents = grossRevenue._sum.amountCents ?? 0;
  const refundCents = refundTotal._sum.amountCents ?? 0;
  const netRevenueCents = Math.max(0, grossRevenueCents - refundCents);
  const paidUserCount = paidUsers.length;
  const filters: PaymentFilters = {
    method: normalizedMethod,
    page: currentPage,
    period: normalizedPeriod,
    plan: normalizedPlanSlug,
    query: normalizedQuery,
    status: normalizedStatus,
  };
  const pagination = {
    currentPage,
    hasNextPage: currentPage * adminTablePageSize < filteredPayments,
    hasPreviousPage: currentPage > 1,
    totalPages: Math.max(1, Math.ceil(filteredPayments / adminTablePageSize)),
  };
  const filterOptions = {
    methods: [
      { label: "All Methods", value: null },
      ...Object.values(PaymentMethod).map((value) => ({
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies PaymentFilterOption[],
    periods: [
      { label: "All Time", value: null },
      { label: "This Month", value: "month" },
      { label: "Last 30 Days", value: "30d" },
    ] satisfies PaymentFilterOption[],
    plans: [
      { label: "All Plans", value: null },
      ...planOptions.map((plan) => ({ label: plan.name, value: plan.slug })),
    ] satisfies PaymentFilterOption[],
    statuses: [
      { label: "All Status", value: null },
      ...Object.values(PaymentStatus).map((value) => ({
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies PaymentFilterOption[],
  };
  const paymentUserImageUrls = await getLatestProfileImageUrls(
    payments.map((payment) => payment.user.id),
  );

  return {
    filterOptions,
    filters,
    pagination,
    revenueCards: [
      {
        label: "Net Revenue",
        amount: netRevenueCents,
        compact: true,
        caption: "After recorded refunds",
        tone: "border-emerald-500/18 bg-emerald-500/10 text-emerald-200",
      },
      {
        label: "Avg. Revenue Per User",
        amount: paidUserCount > 0 ? Math.round(netRevenueCents / paidUserCount) : 0,
        compact: false,
        caption: "Across paid users",
        tone: "border-violet-500/18 bg-violet-500/10 text-violet-200",
      },
      {
        label: "Pending Settlement",
        amount: pendingSettlement._sum.amountCents ?? 0,
        compact: true,
        caption: "Awaiting confirmation",
        tone: "border-blue-500/18 bg-blue-500/10 text-blue-200",
      },
    ],
    rows: payments.map((payment, index) => {
      const name = formatUserName(payment.user);

      return {
        amount: payment.amountCents,
        avatarTone: getAvatarTone(index),
        date: dateFormatter.format(payment.paidAt ?? payment.createdAt),
        email: payment.user.email,
        id: payment.id,
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: payment.user.imageUrl,
          latestImageUrls: paymentUserImageUrls,
          userId: payment.user.id,
        }),
        invoice: payment.invoice?.invoiceNo ?? payment.reference,
        method: payment.method ? formatEnumLabel(payment.method) : "Unknown",
        plan: payment.plan?.name ?? "No plan",
        planTone: getPlanTone(index),
        status: formatEnumLabel(payment.status),
        statusTone: getStatusTone(payment.status),
        user: name,
      };
    }),
    stats: [
      {
        label: "Gross Revenue",
        amount: grossRevenueCents,
        compact: true,
        delta: formatNumber(filteredPayments),
        up: true,
        sub: "payments in view",
        icon: Banknote,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Paid Users",
        value: formatNumber(paidUserCount),
        delta: formatPercent(paidUserCount, Math.max(paidUserCount, filteredPayments)),
        up: true,
        sub: "unique payers",
        icon: Users,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Subscriptions",
        value: formatNumber(subscriptionCount),
        delta: "Active",
        up: true,
        sub: "recurring plans",
        icon: WalletCards,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Failed Payments",
        value: formatNumber(failedPayments),
        delta: formatPercent(failedPayments, Math.max(1, filteredPayments)),
        up: failedPayments === 0,
        sub: "needs follow-up",
        icon: AlertCircle,
        iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
      },
      {
        label: "Refunds",
        amount: refundCents,
        compact: true,
        delta: formatPercent(refundCents, Math.max(1, grossRevenueCents)),
        up: refundCents === 0,
        sub: "processed",
        icon: RefreshCw,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
    ],
  };
}

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    method?: string | string[];
    page?: string | string[];
    period?: string | string[];
    plan?: string | string[];
    q?: string | string[];
    status?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const { filterOptions, filters, pagination, revenueCards, rows, stats } =
    await getAdminPaymentsPageData({
      method: getSearchParamValue(query.method),
      page: getSearchParamNumber(query.page),
      period: getSearchParamValue(query.period),
      planSlug: getSearchParamValue(query.plan),
      searchQuery: getSearchParamValue(query.q),
      status: getSearchParamValue(query.status),
    });
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );
  const selectedStatusLabel =
    filterOptions.statuses.find((option) => option.value === filters.status)
      ?.label ?? "All Status";
  const selectedPlanLabel =
    filterOptions.plans.find((option) => option.value === filters.plan)?.label ??
    "All Plans";
  const selectedMethodLabel =
    filterOptions.methods.find((option) => option.value === filters.method)
      ?.label ?? "All Methods";
  const selectedPeriodLabel =
    filterOptions.periods.find((option) => option.value === filters.period)
      ?.label ?? "All Time";
  const statusFilterOptions = filterOptions.statuses.map((option) => ({
    href: paymentFilterHref(filters, "status", option.value),
    key: option.value ?? "all-statuses",
    label: option.label,
    selected: filters.status === option.value,
    value: option.value ?? "all",
  }));
  const planFilterOptions = filterOptions.plans.map((option) => ({
    href: paymentFilterHref(filters, "plan", option.value),
    key: option.value ?? "all-plans",
    label: option.label,
    selected: filters.plan === option.value,
    value: option.value ?? "all",
  }));
  const methodFilterOptions = filterOptions.methods.map((option) => ({
    href: paymentFilterHref(filters, "method", option.value),
    key: option.value ?? "all-methods",
    label: option.label,
    selected: filters.method === option.value,
    value: option.value ?? "all",
  }));
  const periodFilterOptions = filterOptions.periods.map((option) => ({
    href: paymentFilterHref(filters, "period", option.value),
    key: option.value ?? "all-periods",
    label: option.label,
    selected: filters.period === option.value,
    value: option.value ?? "all",
  }));

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Payments
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Track user payments, subscriptions, refunds, and failed charges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Payments
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <ReceiptText size={14} />
            Create Invoice
          </button>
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
                  {typeof stat.amount === "number" ? (
                    <>
                      N
                      {formatCurrency(
                        stat.amount,
                        stat.compact
                          ? { notation: "compact", maximumFractionDigits: 2 }
                          : undefined,
                      )}
                    </>
                  ) : (
                    stat.value
                  )}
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

      <section className="grid gap-3 lg:grid-cols-3">
        {revenueCards.map((card) => (
          <article
            key={card.label}
            className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.16)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  {card.label}
                </p>
                <h2 className="mt-2 text-[26px] font-semibold leading-none tracking-[-0.05em] text-slate-50">
                  N
                  {formatCurrency(
                    card.amount,
                    card.compact
                      ? { notation: "compact", maximumFractionDigits: 2 }
                      : undefined,
                  )}
                </h2>
                <p className="mt-2 text-[12px] text-slate-500">{card.caption}</p>
              </div>
              <span
                className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${card.tone}`}
              >
                Live
              </span>
            </div>
          </article>
        ))}
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form
              action="/admin/payments"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
              {filters.plan ? <input type="hidden" name="plan" value={filters.plan} /> : null}
              {filters.method ? <input type="hidden" name="method" value={filters.method} /> : null}
              {filters.period ? <input type="hidden" name="period" value={filters.period} /> : null}
              <button
                type="submit"
                className="shrink-0 text-slate-500 transition hover:text-slate-300"
                aria-label="Search payments"
              >
                <Search size={15} />
              </button>
              <input
                name="q"
                defaultValue={filters.query ?? ""}
                placeholder="Search user, email, payment ID..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <AdminUsersSelectFilter
                label={selectedStatusLabel}
                options={statusFilterOptions}
              />
              <AdminUsersSelectFilter
                label={selectedPlanLabel}
                options={planFilterOptions}
              />
              <AdminUsersSelectFilter
                label={selectedMethodLabel}
                options={methodFilterOptions}
              />
              <AdminUsersSelectFilter
                label={selectedPeriodLabel}
                options={periodFilterOptions}
              />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  User
                </th>
                <th className="w-[15%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Plan
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Amount
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Method
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Date
                </th>
                <th className="w-[8%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.length > 0 ? (
                rows.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        {payment.imageUrl ? (
                          <Image
                            src={payment.imageUrl}
                            alt={`${payment.user} profile image`}
                            width={36}
                            height={36}
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/10"
                            unoptimized
                          />
                        ) : (
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${payment.avatarTone}`}
                          >
                            {initials(payment.user)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {payment.user}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                            {payment.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex max-w-full truncate rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${payment.planTone}`}
                      >
                        {payment.plan}
                      </span>
                    </td>

                  <td className="px-3 py-3.5 text-[12px] font-semibold text-slate-200">
                    N{formatCurrency(payment.amount)}
                  </td>

                    <td className="px-3 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
                        <CreditCard size={12} className="text-slate-600" />
                        {payment.method}
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${payment.statusTone}`}
                      >
                        {payment.status}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 font-mono text-[11px] text-slate-500">
                      {payment.date}
                    </td>

                    <td className="px-4 py-3.5">
                      <AdminPaymentRowActions paymentId={payment.id} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-[12px] text-slate-500"
                  >
                    No payments match those filters.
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
                ? paymentPageHref(filters, pagination.currentPage - 1)
                : paymentPageHref(filters, pagination.currentPage)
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
                href={paymentPageHref(filters, item)}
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
                ? paymentPageHref(filters, pagination.currentPage + 1)
                : paymentPageHref(filters, pagination.currentPage)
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



