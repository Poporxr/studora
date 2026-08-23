import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, Eye, Search, ShieldQuestion, XCircle } from "lucide-react";
import { AccountAppealStatus, type Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

const pageSize = 12;
type AppealOrder = "latest" | "oldest";

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();
  return normalized && normalized in AccountAppealStatus ? normalized as AccountAppealStatus : null;
}

function normalizeOrder(value: string | null | undefined): AppealOrder {
  return value === "oldest" ? "oldest" : "latest";
}

function formatEnumLabel(value: string) {
  return value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" }).format(value);
}

function formatName(user: { email: string; firstName: string | null; lastName: string | null }) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email;
}

function initials(name: string) {
  return name.split(" ").map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase();
}

function statusTone(status: AccountAppealStatus) {
  if (status === AccountAppealStatus.OPEN) return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  if (status === AccountAppealStatus.REVIEWING) return "border-sky-500/18 bg-sky-500/14 text-sky-200";
  if (status === AccountAppealStatus.ACCEPTED) return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function appealHref(filters: { order: AppealOrder; page: number; query: string | null; status: AccountAppealStatus | null }, next: Partial<{ order: AppealOrder; page: number; query: string | null; status: AccountAppealStatus | null }>) {
  const merged = { ...filters, ...next };
  const params = new URLSearchParams();
  if (merged.status) params.set("status", merged.status);
  if (merged.order !== "latest") params.set("order", merged.order);
  if (merged.query) params.set("q", merged.query);
  if (merged.page > 1) params.set("page", String(merged.page));
  const query = params.toString();
  return query ? `/admin/account-appeals?${query}` : "/admin/account-appeals";
}

function paginationItems(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages]);
  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) if (page >= 1 && page <= totalPages) pages.add(page);
  const sorted = Array.from(pages).sort((a, b) => a - b);
  const items: Array<number | "..."> = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous && page - previous > 1) items.push("...");
    items.push(page);
  });
  return items;
}

function orderBy(order: AppealOrder): Prisma.AccountAppealOrderByWithRelationInput[] {
  return order === "oldest" ? [{ createdAt: "asc" }] : [{ createdAt: "desc" }];
}

async function getPageData({ order, page, query, status }: { order: string | null; page: number; query: string | null; status: string | null }) {
  const normalizedQuery = query?.trim() || null;
  const normalizedStatus = normalizeStatus(status);
  const normalizedOrder = normalizeOrder(order);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * pageSize;
  const where: Prisma.AccountAppealWhereInput = {
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedQuery ? { OR: [
      { message: { contains: normalizedQuery, mode: "insensitive" } },
      { reasonSnapshot: { contains: normalizedQuery, mode: "insensitive" } },
      { resolutionNote: { contains: normalizedQuery, mode: "insensitive" } },
      { user: { email: { contains: normalizedQuery, mode: "insensitive" } } },
      { user: { firstName: { contains: normalizedQuery, mode: "insensitive" } } },
      { user: { lastName: { contains: normalizedQuery, mode: "insensitive" } } },
    ] } : {}),
  };

  const [appeals, filtered, total, open, reviewing, accepted, rejected] = await Promise.all([
    prisma.accountAppeal.findMany({
      where,
      orderBy: orderBy(normalizedOrder),
      skip,
      take: pageSize,
      include: {
        reviewedBy: { select: { email: true, firstName: true, lastName: true } },
        user: { select: { email: true, firstName: true, id: true, lastName: true, status: true, username: true } },
      },
    }),
    prisma.accountAppeal.count({ where }),
    prisma.accountAppeal.count(),
    prisma.accountAppeal.count({ where: { status: AccountAppealStatus.OPEN } }),
    prisma.accountAppeal.count({ where: { status: AccountAppealStatus.REVIEWING } }),
    prisma.accountAppeal.count({ where: { status: AccountAppealStatus.ACCEPTED } }),
    prisma.accountAppeal.count({ where: { status: AccountAppealStatus.REJECTED } }),
  ]);

  const filters = { order: normalizedOrder, page: currentPage, query: normalizedQuery, status: normalizedStatus };
  return {
    appeals,
    filters,
    pagination: { currentPage, hasNextPage: currentPage * pageSize < filtered, hasPreviousPage: currentPage > 1, totalPages: Math.max(1, Math.ceil(filtered / pageSize)) },
    stats: [
      { href: "/admin/account-appeals", icon: ShieldQuestion, iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300", label: "Total Appeals", sub: "all time", value: formatNumber(total) },
      { href: "/admin/account-appeals?status=OPEN", icon: AlertTriangle, iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300", label: "Open", sub: "needs triage", value: formatNumber(open) },
      { href: "/admin/account-appeals?status=REVIEWING", icon: Clock3, iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300", label: "Reviewing", sub: "in progress", value: formatNumber(reviewing) },
      { href: "/admin/account-appeals?status=ACCEPTED", icon: CheckCircle2, iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300", label: "Accepted", sub: "restored", value: formatNumber(accepted) },
      { href: "/admin/account-appeals?status=REJECTED", icon: XCircle, iconBg: "bg-slate-500/10 border-slate-500/20 text-slate-300", label: "Rejected", sub: "closed", value: formatNumber(rejected) },
    ],
  };
}

function FilterMenu({ label, options }: { label: string; options: { href: string; label: string }[] }) {
  return <details className="group relative"><summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">{label}</summary><div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1 shadow-2xl">{options.map((option) => <Link key={option.href} href={option.href} className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-300 hover:bg-white/[0.04] hover:text-white">{option.label}</Link>)}</div></details>;
}

export default async function AdminAccountAppealsPage({ searchParams }: { searchParams: Promise<{ order?: string | string[]; page?: string | string[]; q?: string | string[]; status?: string | string[] }> }) {
  const query = await searchParams;
  const { appeals, filters, pagination, stats } = await getPageData({ order: getSearchParamValue(query.order), page: getSearchParamNumber(query.page), query: getSearchParamValue(query.q), status: getSearchParamValue(query.status) });
  const pages = paginationItems(pagination.currentPage, pagination.totalPages);

  return <div className="mx-auto w-full max-w-[1240px] space-y-4">
    <div><h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">Account Appeals</h1><p className="mt-1.5 text-[13px] text-slate-400">Review suspension appeals, inspect user history, and restore or close accounts.</p></div>
    <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]"><div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">{stats.map((stat) => { const Icon = stat.icon; return <Link key={stat.label} href={stat.href} className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"><div className="flex items-start justify-between gap-2"><p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">{stat.label}</p><div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}><Icon className="h-3 w-3" strokeWidth={2} /></div></div><h3 className="mt-2 text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">{stat.value}</h3><p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p></Link>; })}</div></section>
    <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
      <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3"><div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between"><form action="/admin/account-appeals" className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[360px] lg:w-[460px]">{filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}<button type="submit" className="shrink-0 text-slate-500 transition hover:text-slate-300" aria-label="Search appeals"><Search size={15} /></button><input name="q" defaultValue={filters.query ?? ""} placeholder="Search users, reasons, or appeal text..." className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500" /></form><div className="flex flex-wrap gap-2"><FilterMenu label={filters.status ? formatEnumLabel(filters.status) : "All Status"} options={[{ label: "All Status", href: appealHref(filters, { status: null, page: 1 }) }, ...Object.values(AccountAppealStatus).map((value) => ({ label: formatEnumLabel(value), href: appealHref(filters, { status: value, page: 1 }) }))]} /><FilterMenu label={filters.order === "oldest" ? "Oldest First" : "Latest First"} options={[{ label: "Latest First", href: appealHref(filters, { order: "latest", page: 1 }) }, { label: "Oldest First", href: appealHref(filters, { order: "oldest", page: 1 }) }]} /></div></div></div>
      <div className="overflow-x-auto overflow-y-visible"><table className="w-full min-w-[940px] table-fixed border-collapse"><thead><tr className="bg-[#0f1629]"><th className="w-[28%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Student</th><th className="w-[36%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Appeal</th><th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Status</th><th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Date</th><th className="w-[9%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Open</th></tr></thead><tbody>{appeals.length > 0 ? appeals.map((appeal) => { const userName = formatName(appeal.user); return <tr key={appeal.id} className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"><td className="px-4 py-3.5"><Link href={`/admin/users/${appeal.user.id}`} className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-[10px] font-semibold text-slate-900">{initials(userName)}</span><span className="min-w-0"><span className="block truncate text-[12.5px] font-medium text-slate-100">{userName}</span><span className="mt-0.5 block truncate text-[10.5px] text-slate-500">{appeal.user.email}</span></span></Link></td><td className="px-3 py-3.5"><Link href={`/admin/account-appeals/${appeal.id}`} className="block min-w-0"><p className="truncate text-[12.5px] text-slate-200">{appeal.message}</p><p className="mt-0.5 truncate text-[11px] text-slate-500">{appeal.reasonSnapshot || "No suspension reason snapshot"}</p></Link></td><td className="px-3 py-3.5"><span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${statusTone(appeal.status)}`}>{formatEnumLabel(appeal.status)}</span>{appeal.reviewedBy ? <p className="mt-1 truncate text-[10.5px] text-slate-500">{formatName(appeal.reviewedBy)}</p> : null}</td><td className="px-3 py-3.5 text-[12px] text-slate-400">{formatDate(appeal.createdAt)}</td><td className="px-4 py-3.5 text-center"><Link href={`/admin/account-appeals/${appeal.id}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#25314d] bg-[#0b1120] text-slate-300 hover:border-indigo-500/30 hover:text-white"><Eye size={14} /></Link></td></tr>; }) : <tr><td colSpan={5} className="px-4 py-12 text-center"><p className="text-[14px] font-semibold text-slate-200">No appeals found</p><p className="mt-1 text-[12px] text-slate-500">Appeals submitted by suspended users will appear here.</p></td></tr>}</tbody></table></div>
      {pagination.totalPages > 1 ? <div className="flex items-center justify-between gap-3 border-t border-[#1a2238] px-4 py-3 text-[12px] text-slate-500"><span>Page {pagination.currentPage} of {pagination.totalPages}</span><div className="flex items-center gap-1.5">{pages.map((item, index) => item === "..." ? <span key={`ellipsis-${index}`} className="px-2 text-slate-600">...</span> : <Link key={item} href={appealHref(filters, { page: item })} className={`flex h-8 min-w-8 items-center justify-center rounded-[9px] border px-2 ${item === pagination.currentPage ? "border-indigo-500/30 bg-indigo-500/15 text-indigo-100" : "border-[#25314d] bg-[#0b1120] text-slate-300"}`}>{item}</Link>)}</div></div> : null}
    </section>
  </div>;
}

