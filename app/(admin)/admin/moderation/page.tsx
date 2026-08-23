import Link from "next/link";
import { AlertTriangle, Clock3, Eye, MoreVertical, Search, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { ContentModerationStatus, ContentModerationTargetType, type Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

const pageSize = 12;

type ReviewOrder = "latest" | "oldest";

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();
  return normalized && normalized in ContentModerationStatus ? normalized as ContentModerationStatus : null;
}

function normalizeTarget(value: string | null | undefined) {
  const normalized = value?.toUpperCase();
  return normalized && normalized in ContentModerationTargetType ? normalized as ContentModerationTargetType : null;
}

function normalizeOrder(value: string | null | undefined): ReviewOrder {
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

function formatUserName(user: { email: string; firstName: string | null; lastName: string | null } | null) {
  if (!user) return "Unknown user";
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email;
}

function initials(name: string) {
  return name.split(" ").map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase();
}

function statusTone(status: ContentModerationStatus) {
  if (status === ContentModerationStatus.APPROVED) return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  if (status === ContentModerationStatus.REJECTED || status === ContentModerationStatus.FAILED) return "border-rose-500/18 bg-rose-500/14 text-rose-200";
  if (status === ContentModerationStatus.NEEDS_REVIEW) return "border-violet-500/18 bg-violet-500/14 text-violet-200";
  return "border-amber-500/18 bg-amber-500/14 text-amber-200";
}

function targetLabel(target: ContentModerationTargetType) {
  return target === ContentModerationTargetType.RESOURCE ? "Post" : "Profile photo";
}

function moderationHref(filters: { order: ReviewOrder; page: number; query: string | null; status: ContentModerationStatus | null; target: ContentModerationTargetType | null }, next: Partial<{ order: ReviewOrder; page: number; query: string | null; status: ContentModerationStatus | null; target: ContentModerationTargetType | null }>) {
  const merged = { ...filters, ...next };
  const params = new URLSearchParams();
  if (merged.status) params.set("status", merged.status);
  if (merged.target) params.set("target", merged.target);
  if (merged.order !== "latest") params.set("order", merged.order);
  if (merged.query) params.set("q", merged.query);
  if (merged.page > 1) params.set("page", String(merged.page));
  const query = params.toString();
  return query ? `/admin/moderation?${query}` : "/admin/moderation";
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

function orderBy(order: ReviewOrder): Prisma.ContentModerationReviewOrderByWithRelationInput[] {
  return order === "oldest" ? [{ createdAt: "asc" }] : [{ createdAt: "desc" }];
}

async function getPageData({ order, page, query, status, target }: { order: string | null; page: number; query: string | null; status: string | null; target: string | null }) {
  const normalizedQuery = query?.trim() || null;
  const normalizedStatus = normalizeStatus(status);
  const normalizedTarget = normalizeTarget(target);
  const normalizedOrder = normalizeOrder(order);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * pageSize;
  const where: Prisma.ContentModerationReviewWhereInput = {
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedTarget ? { targetType: normalizedTarget } : {}),
    ...(normalizedQuery ? {
      OR: [
        { reason: { contains: normalizedQuery, mode: "insensitive" } },
        { policyCategory: { contains: normalizedQuery, mode: "insensitive" } },
        { user: { email: { contains: normalizedQuery, mode: "insensitive" } } },
        { user: { firstName: { contains: normalizedQuery, mode: "insensitive" } } },
        { user: { lastName: { contains: normalizedQuery, mode: "insensitive" } } },
        { resource: { title: { contains: normalizedQuery, mode: "insensitive" } } },
        { uploadedDocument: { fileName: { contains: normalizedQuery, mode: "insensitive" } } },
      ],
    } : {}),
  };

  const allRows = await prisma.contentModerationReview.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, targetId: true, targetType: true },
  });
  const seenTargets = new Set<string>();
  const latestRows = allRows.filter((review) => {
    const key = review.targetType + ":" + review.targetId;
    if (seenTargets.has(key)) return false;
    seenTargets.add(key);
    return true;
  });
  const latestIds = latestRows.map((review) => review.id);
  const latestWhere: Prisma.ContentModerationReviewWhereInput = { AND: [where, { id: { in: latestIds } }] };

  const [reviews, filtered] = await Promise.all([
    prisma.contentModerationReview.findMany({
      where: latestWhere,
      orderBy: orderBy(normalizedOrder),
      skip,
      take: pageSize,
      include: {
        resource: { select: { id: true, title: true, status: true } },
        uploadedDocument: { select: { fileName: true, id: true, processingStatus: true } },
        user: { select: { email: true, firstName: true, id: true, lastName: true } },
      },
    }),
    prisma.contentModerationReview.count({ where: latestWhere }),
  ]);
  const total = latestRows.length;
  const pending = latestRows.filter((review) => review.status === ContentModerationStatus.PENDING || review.status === ContentModerationStatus.SUBMITTED).length;
  const needsReview = latestRows.filter((review) => review.status === ContentModerationStatus.NEEDS_REVIEW).length;
  const rejected = latestRows.filter((review) => review.status === ContentModerationStatus.REJECTED).length;
  const failed = latestRows.filter((review) => review.status === ContentModerationStatus.FAILED).length;

  const filters = { order: normalizedOrder, page: currentPage, query: normalizedQuery, status: normalizedStatus, target: normalizedTarget };
  return {
    filters,
    pagination: { currentPage, hasNextPage: currentPage * pageSize < filtered, hasPreviousPage: currentPage > 1, totalPages: Math.max(1, Math.ceil(filtered / pageSize)) },
    reviews,
    stats: [
      { href: "/admin/moderation", icon: ShieldCheck, iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300", label: "Total Reviews", sub: "all time", value: formatNumber(total) },
      { href: "/admin/moderation?status=PENDING", icon: Clock3, iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300", label: "Pending", sub: "awaiting result", value: formatNumber(pending) },
      { href: "/admin/moderation?status=NEEDS_REVIEW", icon: AlertTriangle, iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300", label: "Needs Review", sub: "manual queue", value: formatNumber(needsReview) },
      { href: "/admin/moderation?status=REJECTED", icon: XCircle, iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300", label: "Rejected", sub: "hidden content", value: formatNumber(rejected) },
      { href: "/admin/moderation?status=FAILED", icon: ShieldAlert, iconBg: "bg-slate-500/10 border-slate-500/20 text-slate-300", label: "Failed", sub: "retry needed", value: formatNumber(failed) },
    ],
  };
}

function FilterMenu({ label, options }: { label: string; options: { href: string; label: string }[] }) {
  return (
    <details className="group relative">
      <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
        {label}
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1 shadow-2xl">
        {options.map((option) => (
          <Link key={option.href} href={option.href} className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-300 hover:bg-white/[0.04] hover:text-white">
            {option.label}
          </Link>
        ))}
      </div>
    </details>
  );
}

type ReviewRow = Awaited<ReturnType<typeof getPageData>>["reviews"][number];

function ReviewActions({ review, reviewHref }: { review: ReviewRow; reviewHref: string }) {
  const userHref = review.user ? `/admin/users/${review.user.id}` : "/admin/users";
  const targetHref = review.resource ? `/admin/resources/${review.resource.id}` : userHref;

  return (
    <div className="flex items-center justify-center gap-1.5">
      <Link href={reviewHref} aria-label="Open moderation review" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#25314d] bg-[#0b1120] text-slate-300 hover:border-indigo-500/30 hover:text-white">
        <Eye size={14} />
      </Link>
      <details className="group relative">
        <summary aria-label="Moderation actions" className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full border border-[#25314d] bg-[#0b1120] text-slate-300 transition hover:border-indigo-500/30 hover:text-white">
          <MoreVertical size={14} />
        </summary>
        <div className="absolute right-0 z-30 mt-2 w-44 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1 text-left shadow-2xl">
          <Link href={reviewHref} className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-300 hover:bg-white/[0.04] hover:text-white">View review</Link>
          <Link href={targetHref} className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-300 hover:bg-white/[0.04] hover:text-white">View target</Link>
          <Link href={userHref} className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-300 hover:bg-white/[0.04] hover:text-white">View user</Link>
        </div>
      </details>
    </div>
  );
}
export default async function AdminModerationPage({ searchParams }: { searchParams: Promise<{ order?: string | string[]; page?: string | string[]; q?: string | string[]; status?: string | string[]; target?: string | string[] }> }) {
  const query = await searchParams;
  const { filters, pagination, reviews, stats } = await getPageData({
    order: getSearchParamValue(query.order),
    page: getSearchParamNumber(query.page),
    query: getSearchParamValue(query.q),
    status: getSearchParamValue(query.status),
    target: getSearchParamValue(query.target),
  });
  const pages = paginationItems(pagination.currentPage, pagination.totalPages);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">Moderation</h1>
          <p className="mt-1.5 text-[13px] text-slate-400">Review Hive decisions, hidden posts, profile photo candidates, and manual moderation follow-up.</p>
        </div>
        <Link href="/admin/reports" className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
          <ShieldAlert size={14} /> Student reports
        </Link>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} href={stat.href} className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">{stat.label}</p>
                  <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}><Icon className="h-3 w-3" strokeWidth={2} /></div>
                </div>
                <h3 className="mt-2 text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">{stat.value}</h3>
                <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form action="/admin/moderation" className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[360px] lg:w-[460px]">
              {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
              {filters.target ? <input type="hidden" name="target" value={filters.target} /> : null}
              <button type="submit" className="shrink-0 text-slate-500 transition hover:text-slate-300" aria-label="Search moderation reviews"><Search size={15} /></button>
              <input name="q" defaultValue={filters.query ?? ""} placeholder="Search users, posts, files, or policy category..." className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500" />
            </form>
            <div className="flex flex-wrap gap-2">
              <FilterMenu label={filters.status ? formatEnumLabel(filters.status) : "All Status"} options={[{ label: "All Status", href: moderationHref(filters, { status: null, page: 1 }) }, ...Object.values(ContentModerationStatus).map((value) => ({ label: formatEnumLabel(value), href: moderationHref(filters, { status: value, page: 1 }) }))]} />
              <FilterMenu label={filters.target ? formatEnumLabel(filters.target) : "All Targets"} options={[{ label: "All Targets", href: moderationHref(filters, { target: null, page: 1 }) }, ...Object.values(ContentModerationTargetType).map((value) => ({ label: formatEnumLabel(value), href: moderationHref(filters, { target: value, page: 1 }) }))]} />
              <FilterMenu label={filters.order === "oldest" ? "Oldest First" : "Latest First"} options={[{ label: "Latest First", href: moderationHref(filters, { order: "latest", page: 1 }) }, { label: "Oldest First", href: moderationHref(filters, { order: "oldest", page: 1 }) }]} />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full min-w-[980px] table-fixed border-collapse">
            <thead><tr className="bg-[#0f1629]">
              <th className="w-[28%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Target</th>
              <th className="w-[15%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Status</th>
              <th className="w-[17%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Policy</th>
              <th className="w-[22%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">User</th>
              <th className="w-[9%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Date</th>
              <th className="w-[9%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">Actions</th>
            </tr></thead>
            <tbody>
              {reviews.length > 0 ? reviews.map((review) => {
                const reviewHref = `/admin/moderation/${review.id}`;
                const userName = formatUserName(review.user);
                const title = review.resource?.title ?? review.uploadedDocument?.fileName ?? "Moderation target";
                return (
                  <tr key={review.id} className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0">
                    <td><Link href={reviewHref} className="block min-w-0 px-4 py-3.5"><div className="truncate text-[12.5px] font-medium text-slate-100">{title}</div><div className="mt-0.5 text-[11px] text-slate-500">{targetLabel(review.targetType)} - {review.provider}</div></Link></td>
                    <td><Link href={reviewHref} className="block px-3 py-3.5"><span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${statusTone(review.status)}`}>{formatEnumLabel(review.status)}</span></Link></td>
                    <td><Link href={reviewHref} className="block min-w-0 px-3 py-3.5"><p className="truncate text-[12px] text-slate-300">{review.policyCategory ? formatEnumLabel(review.policyCategory) : "No violation"}</p><p className="mt-0.5 text-[10.5px] text-slate-500">{review.points} pts - {review.score?.toFixed(2) ?? "--"}</p></Link></td>
                    <td><Link href={reviewHref} className="flex min-w-0 items-center gap-2.5 px-3 py-3.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-[10px] font-semibold text-slate-900">{initials(userName)}</span><span className="min-w-0"><span className="block truncate text-[12.5px] font-medium text-slate-100">{userName}</span><span className="mt-0.5 block truncate text-[10.5px] text-slate-500">{review.user?.email ?? "No account"}</span></span></Link></td>
                    <td><Link href={reviewHref} className="block px-3 py-3.5 text-[12px] text-slate-400">{formatDate(review.createdAt)}</Link></td>
                    <td className="px-4 py-3.5 text-center"><ReviewActions review={review} reviewHref={reviewHref} /></td>
                  </tr>
                );
              }) : <tr><td colSpan={6} className="px-4 py-12 text-center"><p className="text-[14px] font-semibold text-slate-200">No moderation reviews found</p><p className="mt-1 text-[12px] text-slate-500">Hive moderation results will appear here after posts and profile photos are checked.</p></td></tr>}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 ? <div className="flex items-center justify-between gap-3 border-t border-[#1a2238] px-4 py-3 text-[12px] text-slate-500"><span>Page {pagination.currentPage} of {pagination.totalPages}</span><div className="flex items-center gap-1.5">{pages.map((item, index) => item === "..." ? <span key={`ellipsis-${index}`} className="px-2 text-slate-600">...</span> : <Link key={item} href={moderationHref(filters, { page: item })} className={`flex h-8 min-w-8 items-center justify-center rounded-[9px] border px-2 ${item === pagination.currentPage ? "border-indigo-500/30 bg-indigo-500/15 text-indigo-100" : "border-[#25314d] bg-[#0b1120] text-slate-300"}`}>{item}</Link>)}</div></div> : null}
      </section>
    </div>
  );
}

