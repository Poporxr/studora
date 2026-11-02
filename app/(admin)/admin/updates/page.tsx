import Link from "next/link";
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Mail,
  MessageSquareText,
  Search,
  Send,
  Smartphone,
} from "lucide-react";
import {
  AdminMessageAudience,
  AdminMessageChannel,
  AdminMessageStatus,
  AdminMessageType,
  UserRole,
  UserStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getAdminEmailSetupIssue } from "@/lib/admin-email-config";
import { AdminRowActions } from "../_components/AdminRowActions";
import {
  AdminUpdateComposer,
  type AdminUpdateComposerOptions,
} from "../_components/updates/AdminUpdateComposer";
import { createAdminMessage } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const pageSize = 12;

type UpdateOrder = "latest" | "oldest";

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in AdminMessageStatus
    ? (normalized as AdminMessageStatus)
    : null;
}

function normalizeChannel(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in AdminMessageChannel
    ? (normalized as AdminMessageChannel)
    : null;
}

function normalizeAudience(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in AdminMessageAudience
    ? (normalized as AdminMessageAudience)
    : null;
}

function normalizeOrder(value: string | null | undefined): UpdateOrder {
  return value === "oldest" ? "oldest" : "latest";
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

function formatDate(value: Date | null) {
  if (!value) return "Not scheduled";

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    year: "numeric",
  }).format(value);
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
} | null) {
  if (!user) return "System";

  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.email;
}

function getStatusTone(status: AdminMessageStatus) {
  if (status === AdminMessageStatus.SENT) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  if (
    status === AdminMessageStatus.QUEUED ||
    status === AdminMessageStatus.SENDING
  ) {
    return "border-sky-500/18 bg-sky-500/14 text-sky-200";
  }

  if (status === AdminMessageStatus.SCHEDULED) {
    return "border-violet-500/18 bg-violet-500/14 text-violet-200";
  }

  if (status === AdminMessageStatus.FAILED || status === AdminMessageStatus.CANCELED) {
    return "border-rose-500/18 bg-rose-500/14 text-rose-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getTypeTone(type: AdminMessageType) {
  if (type === AdminMessageType.MAINTENANCE || type === AdminMessageType.POLICY_SAFETY) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  if (type === AdminMessageType.RESOURCE_UPDATE || type === AdminMessageType.NEW_FEATURE) {
    return "border-sky-500/18 bg-sky-500/14 text-sky-200";
  }

  if (type === AdminMessageType.PROMOTION) {
    return "border-fuchsia-500/18 bg-fuchsia-500/14 text-fuchsia-200";
  }

  return "border-violet-500/18 bg-violet-500/14 text-violet-200";
}

function adminUpdatesHref(
  filters: {
    audience: AdminMessageAudience | null;
    channel: AdminMessageChannel | null;
    order: UpdateOrder;
    page: number;
    query: string | null;
    status: AdminMessageStatus | null;
  },
  next: Partial<{
    audience: AdminMessageAudience | null;
    channel: AdminMessageChannel | null;
    order: UpdateOrder;
    page: number;
    query: string | null;
    status: AdminMessageStatus | null;
  }>,
) {
  const merged = { ...filters, ...next };
  const params = new URLSearchParams();

  if (merged.status) params.set("status", merged.status);
  if (merged.channel) params.set("channel", merged.channel);
  if (merged.audience) params.set("audience", merged.audience);
  if (merged.order !== "latest") params.set("order", merged.order);
  if (merged.query) params.set("q", merged.query);
  if (merged.page > 1) params.set("page", merged.page.toString());

  const query = params.toString();

  return query ? `/admin/updates?${query}` : "/admin/updates";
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

async function getWaitlistCount() {
  try {
    return await prisma.waitlistSignup.count({ where: { newsletterOptIn: true } });
  } catch (error) {
    console.error("[admin-updates] Could not load waitlist count", error);
    return null;
  }
}

async function getComposerOptions(): Promise<AdminUpdateComposerOptions> {
  const [universities, faculties, departments, levels, students, waitlistCount] =
    await Promise.all([
      prisma.institution.findMany({
        where: { deletedAt: null, isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
        take: 80,
      }),
      prisma.faculty.findMany({
        where: { deletedAt: null, isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
        },
        take: 120,
      }),
      prisma.department.findMany({
        where: { deletedAt: null, isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
        },
        take: 160,
      }),
      prisma.academicLevel.findMany({
        orderBy: { rank: "asc" },
        select: {
          id: true,
          name: true,
        },
        take: 120,
      }),
      prisma.user.findMany({
        where: {
          deletedAt: null,
          role: UserRole.STUDENT,
          status: UserStatus.ACTIVE,
        },
        orderBy: [{ firstName: "asc" }, { email: "asc" }],
        select: { email: true, firstName: true, id: true, lastName: true },
        take: 80,
      }),
      getWaitlistCount(),
    ]);

  return {
    audiences: Object.values(AdminMessageAudience).map((value) => ({
      label: formatEnumLabel(value),
      value,
    })),
    channels: Object.values(AdminMessageChannel).map((value) => ({
      label: formatEnumLabel(value),
      value,
    })),
    departments: departments.map((department) => ({
      label: department.name,
      value: department.id,
    })),
    faculties: faculties.map((faculty) => ({
      label: faculty.name,
      value: faculty.id,
    })),
    levels: levels.map((level) => ({
      label: level.name,
      value: level.id,
    })),
    messageTypes: Object.values(AdminMessageType).map((value) => ({
      label: formatEnumLabel(value),
      value,
    })),
    students: students.map((student) => {
      const name = [student.firstName, student.lastName].filter(Boolean).join(" ");

      return {
        label: name ? `${name} - ${student.email}` : student.email,
        value: student.id,
      };
    }),
    universities: universities.map((university) => ({
      label: university.name,
      value: university.id,
    })),
    waitlistCount,
  };
}

async function getAdminUpdatesPageData({
  audience,
  channel,
  order,
  page,
  query,
  status,
}: {
  audience: string | null;
  channel: string | null;
  order: string | null;
  page: number;
  query: string | null;
  status: string | null;
}) {
  const normalizedQuery = query?.trim() || null;
  const normalizedStatus = normalizeStatus(status);
  const normalizedChannel = normalizeChannel(channel);
  const normalizedAudience = normalizeAudience(audience);
  const normalizedOrder = normalizeOrder(order);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * pageSize;
  const where: Prisma.AdminMessageWhereInput = {
    deletedAt: null,
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedChannel ? { channel: normalizedChannel } : {}),
    ...(normalizedAudience ? { audience: normalizedAudience } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { title: { contains: normalizedQuery, mode: "insensitive" } },
            { body: { contains: normalizedQuery, mode: "insensitive" } },
            {
              createdBy: {
                email: { contains: normalizedQuery, mode: "insensitive" },
              },
            },
          ],
        }
      : {}),
  };
  const orderBy: Prisma.AdminMessageOrderByWithRelationInput[] =
    normalizedOrder === "oldest"
      ? [{ createdAt: "asc" }]
      : [{ createdAt: "desc" }];

  const [
    messages,
    filteredMessages,
    totalMessages,
    draftMessages,
    queuedMessages,
    scheduledMessages,
    sentMessages,
    deliveryCounts,
    composerOptions,
  ] = await Promise.all([
    prisma.adminMessage.findMany({
      where,
      orderBy,
      skip,
      take: pageSize,
      include: {
        _count: { select: { recipients: true } },
        createdBy: {
          select: { email: true, firstName: true, lastName: true },
        },
      },
    }),
    prisma.adminMessage.count({ where }),
    prisma.adminMessage.count({ where: { deletedAt: null } }),
    prisma.adminMessage.count({
      where: { deletedAt: null, status: AdminMessageStatus.DRAFT },
    }),
    prisma.adminMessage.count({
      where: { deletedAt: null, status: AdminMessageStatus.QUEUED },
    }),
    prisma.adminMessage.count({
      where: { deletedAt: null, status: AdminMessageStatus.SCHEDULED },
    }),
    prisma.adminMessage.count({
      where: { deletedAt: null, status: AdminMessageStatus.SENT },
    }),
    prisma.adminMessage.aggregate({
      where: { deletedAt: null },
      _sum: {
        deliveredCount: true,
        emailSentCount: true,
        emailFailedCount: true,
        estimatedRecipientCount: true,
        pushSentCount: true,
        readCount: true,
      },
    }),
    getComposerOptions(),
  ]);
  const filters = {
    audience: normalizedAudience,
    channel: normalizedChannel,
    order: normalizedOrder,
    page: currentPage,
    query: normalizedQuery,
    status: normalizedStatus,
  };
  const pagination = {
    currentPage,
    totalPages: Math.max(1, Math.ceil(filteredMessages / pageSize)),
  };

  return {
    composerOptions,
    filters,
    messages,
    pagination,
    stats: [
      {
        href: "/admin/updates?channel=EMAIL",
        icon: Mail,
        iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
        label: "Emails accepted",
        sub: `${formatNumber(deliveryCounts._sum.emailFailedCount ?? 0)} email failures`,
        value: formatNumber(deliveryCounts._sum.emailSentCount ?? 0),
      },
      {
        href: "/admin/updates",
        icon: MessageSquareText,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
        label: "Total Updates",
        sub: "created messages",
        value: formatNumber(totalMessages),
      },
      {
        href: "/admin/updates?status=QUEUED",
        icon: Send,
        iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
        label: "Queued",
        sub: "ready for dispatch",
        value: formatNumber(queuedMessages),
      },
      {
        href: "/admin/updates?status=SCHEDULED",
        icon: CalendarClock,
        iconBg: "bg-indigo-500/10 border-indigo-500/20 text-indigo-300",
        label: "Scheduled",
        sub: "future delivery",
        value: formatNumber(scheduledMessages),
      },
      {
        href: "/admin/updates?status=SENT",
        icon: CheckCircle2,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
        label: "Sent",
        sub: `${formatNumber(deliveryCounts._sum.deliveredCount ?? 0)} delivered`,
        value: formatNumber(sentMessages),
      },
      {
        href: "/admin/updates?channel=PUSH",
        icon: Smartphone,
        iconBg: "bg-cyan-500/10 border-cyan-500/20 text-cyan-300",
        label: "Push Sent",
        sub: "device notifications",
        value: formatNumber(deliveryCounts._sum.pushSentCount ?? 0),
      },
      {
        href: "/admin/updates?status=DRAFT",
        icon: Clock3,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
        label: "Drafts",
        sub: `${formatNumber(draftMessages)} not queued`,
        value: formatNumber(draftMessages),
      },
    ],
  };
}

export default async function AdminUpdatesPage({
  searchParams,
}: {
  searchParams: Promise<{
    audience?: string | string[];
    channel?: string | string[];
    compose?: string | string[];
    order?: string | string[];
    page?: string | string[];
    q?: string | string[];
    status?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const { composerOptions, filters, messages, pagination, stats } =
    await getAdminUpdatesPageData({
      audience: getSearchParamValue(query.audience),
      channel: getSearchParamValue(query.channel),
      order: getSearchParamValue(query.order),
      page: getSearchParamNumber(query.page),
      query: getSearchParamValue(query.q),
      status: getSearchParamValue(query.status),
    });
  const selectedStatusLabel = filters.status
    ? formatEnumLabel(filters.status)
    : "All Status";
  const selectedChannelLabel = filters.channel
    ? formatEnumLabel(filters.channel)
    : "All Channels";
  const selectedAudienceLabel = filters.audience
    ? formatEnumLabel(filters.audience)
    : "All Audiences";
  const selectedOrderLabel =
    filters.order === "oldest" ? "Oldest First" : "Latest First";
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      {getAdminEmailSetupIssue() && <p role="alert" className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200">{getAdminEmailSetupIssue()}</p>}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Updates
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Target, schedule, and track admin messages across in-app and email channels.
          </p>
        </div>

        <AdminUpdateComposer
          action={createAdminMessage}
          initialOpen={getSearchParamValue(query.compose) === "1"}
          options={composerOptions}
        />
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(6,minmax(0,1fr))]">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <Link
                key={stat.label}
                href={stat.href}
                className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                    {stat.label}
                  </p>
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                  >
                    <Icon className="h-3 w-3" strokeWidth={2} />
                  </div>
                </div>
                <h3 className="mt-2 text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form
              action="/admin/updates"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[360px] lg:w-[460px]"
            >
              {filters.status ? (
                <input type="hidden" name="status" value={filters.status} />
              ) : null}
              {filters.channel ? (
                <input type="hidden" name="channel" value={filters.channel} />
              ) : null}
              {filters.audience ? (
                <input type="hidden" name="audience" value={filters.audience} />
              ) : null}
              <button
                type="submit"
                className="shrink-0 text-slate-500 transition hover:text-slate-300"
                aria-label="Search updates"
              >
                <Search size={15} />
              </button>
              <input
                name="q"
                defaultValue={filters.query ?? ""}
                placeholder="Search updates, body text, or authors..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <FilterMenu
                label={selectedStatusLabel}
                options={[
                  {
                    href: adminUpdatesHref(filters, { page: 1, status: null }),
                    label: "All Status",
                  },
                  ...Object.values(AdminMessageStatus).map((value) => ({
                    href: adminUpdatesHref(filters, { page: 1, status: value }),
                    label: formatEnumLabel(value),
                  })),
                ]}
              />
              <FilterMenu
                label={selectedChannelLabel}
                options={[
                  {
                    href: adminUpdatesHref(filters, { channel: null, page: 1 }),
                    label: "All Channels",
                  },
                  ...Object.values(AdminMessageChannel).map((value) => ({
                    href: adminUpdatesHref(filters, { channel: value, page: 1 }),
                    label: formatEnumLabel(value),
                  })),
                ]}
              />
              <FilterMenu
                label={selectedAudienceLabel}
                options={[
                  {
                    href: adminUpdatesHref(filters, { audience: null, page: 1 }),
                    label: "All Audiences",
                  },
                  ...Object.values(AdminMessageAudience).map((value) => ({
                    href: adminUpdatesHref(filters, { audience: value, page: 1 }),
                    label: formatEnumLabel(value),
                  })),
                ]}
              />
              <FilterMenu
                label={selectedOrderLabel}
                options={[
                  {
                    href: adminUpdatesHref(filters, { order: "latest", page: 1 }),
                    label: "Latest First",
                  },
                  {
                    href: adminUpdatesHref(filters, { order: "oldest", page: 1 }),
                    label: "Oldest First",
                  },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full min-w-[1040px] table-fixed border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[32%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Update
                </th>
                <th className="w-[16%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Audience
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Channel
                </th>
                <th className="w-[16%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Delivery
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[6%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {messages.length > 0 ? (
                messages.map((message) => {
                  const authorName = formatUserName(message.createdBy);
                  const scheduleLabel =
                    message.status === AdminMessageStatus.SENT
                      ? formatDate(message.sentAt)
                      : formatDate(message.scheduledFor ?? message.queuedAt);

                  return (
                    <tr
                      key={message.id}
                      className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border ${getTypeTone(message.type)}`}
                          >
                            <Bell className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-medium text-slate-100">
                              <Link href={`/admin/updates/${message.id}`} className="hover:text-indigo-300">{message.title}</Link>
                            </p>
                            <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                              {formatEnumLabel(message.type)} by {authorName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="inline-flex max-w-full rounded-full border border-sky-500/18 bg-sky-500/14 px-2.5 py-0.5 text-[10.5px] text-sky-200">
                          <span className="truncate">
                            {formatEnumLabel(message.audience)}
                          </span>
                        </span>
                        <p className="mt-1 text-[10.5px] text-slate-500">
                          {formatNumber(message.estimatedRecipientCount)} estimated
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2 text-[12px] text-slate-400">
                          {message.channel === AdminMessageChannel.EMAIL ? (
                            <Mail className="h-3.5 w-3.5 text-slate-500" />
                          ) : message.channel === AdminMessageChannel.PUSH ? (
                            <Smartphone className="h-3.5 w-3.5 text-slate-500" />
                          ) : (
                            <MessageSquareText className="h-3.5 w-3.5 text-slate-500" />
                          )}
                          {formatEnumLabel(message.channel)}
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="text-[12px] text-slate-400">{scheduleLabel}</p>
                        <p className="mt-1 text-[10.5px] text-slate-500">
                          {formatNumber(message.deliveredCount)} delivered,{" "}
                          {formatNumber(message.readCount)} read,{" "}
                          {formatNumber(message.pushSentCount)} push
                        </p>
                        <p className="mt-1 text-[10.5px] text-slate-400">
                          {message.emailSentCount} emails accepted · {message.emailFailedCount} failed
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${getStatusTone(message.status)}`}
                        >
                          {formatEnumLabel(message.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <AdminRowActions
                          ariaLabel={`Open actions for ${message.title}`}
                          actions={[
                            { label: "View report & manage", href: `/admin/updates/${message.id}` },
                          ]}
                          menuWidth="w-48"
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-[12px] text-slate-500"
                  >
                    No admin updates match those filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-1.5">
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
                href={adminUpdatesHref(filters, { page: item })}
                aria-current={item === pagination.currentPage ? "page" : undefined}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[9px] border px-2 text-[12px] font-medium transition ${
                  item === pagination.currentPage
                    ? "border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white"
                    : "border-[#25314d] bg-[#0b1120] text-slate-300 hover:border-indigo-500/25 hover:text-indigo-200"
                }`}
              >
                {item}
              </Link>
            ),
          )}
        </div>
      </section>
    </div>
  );
}

function FilterMenu({
  label,
  options,
}: {
  label: string;
  options: Array<{ href: string; label: string }>;
}) {
  return (
    <details className="group relative">
      <summary className="inline-flex h-9 cursor-pointer list-none items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25 [&::-webkit-details-marker]:hidden">
        <span className="max-w-[150px] truncate">{label}</span>
      </summary>
      <div className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] py-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
        {options.map((option) => (
          <Link
            key={option.href}
            href={option.href}
            className="block px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100"
          >
            {option.label}
          </Link>
        ))}
      </div>
    </details>
  );
}
