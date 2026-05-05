import Link from "next/link";
import {
  Users,
  BookOpen,
  Crown,
  ClipboardList,
  Upload,
  Megaphone,
  UserCog,
  Wrench,
  BarChart2,
  Database,
  BrainCircuit,
  HardDrive,
  CreditCard,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  MoreVertical,
  FileText,
  Archive,
  Cpu,
} from "lucide-react";

import {
  PlanTier,
  SubmissionStatus,
  SubscriptionStatus,
  ToolSessionStatus,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth/current-user";
import { AdminDashboardClock } from "../_components/dashboard/AdminDashboardClock";
import { AdminPlatformActivityChart } from "../_components/dashboard/AdminPlatformActivityChart";

export const revalidate = 120;

const quickActions = [
  { label: "Upload Resource", icon: Upload, href: "/admin/resources", iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300" },
  { label: "Review Submissions", icon: ClipboardList, href: "/admin/submissions", iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300" },
  { label: "Create Announcement", icon: Megaphone, href: "/admin/updates", iconBg: "bg-orange-500/10 border-orange-500/20 text-orange-300" },
  { label: "Manage Users", icon: UserCog, href: "/admin/users", iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300" },
  { label: "Configure Tools", icon: Cpu, href: "/admin/tools", iconBg: "bg-indigo-500/10 border-indigo-500/20 text-indigo-300" },
  { label: "View Analytics", icon: BarChart2, href: "/admin/dashboard", iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300" },
] as const;

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatPercentDelta(current: number, previous: number) {
  if (previous === 0) {
    return current > 0 ? "100%" : "0%";
  }

  return `${Math.abs(((current - previous) / previous) * 100).toFixed(1)}%`;
}

function formatRelativeTime(date: Date) {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60000));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  if (hours < 24) {
    return `${hours}h ago`;
  }

  if (days === 1) {
    return "Yday";
  }

  if (days < 7) {
    return `${days}d ago`;
  }

  return dateFormatter.format(date);
}

function formatResourceType(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatSubmissionStatus(value: SubmissionStatus) {
  const labels: Record<SubmissionStatus, string> = {
    SUBMITTED: "Pending",
    UNDER_REVIEW: "Reviewing",
    CHANGES_REQUESTED: "Changes",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    WITHDRAWN: "Withdrawn",
  };

  return labels[value];
}

function getSubmissionStatusTone(value: SubmissionStatus) {
  if (value === SubmissionStatus.APPROVED) {
    return "bg-emerald-500/10 border-emerald-500/20 text-emerald-200";
  }

  if (value === SubmissionStatus.REJECTED || value === SubmissionStatus.WITHDRAWN) {
    return "bg-rose-500/10 border-rose-500/20 text-rose-200";
  }

  return "bg-amber-500/10 border-amber-500/20 text-amber-200";
}

function getFileExtension(fileName: string | null | undefined) {
  const extension = fileName?.split(".").pop()?.toUpperCase();
  return extension && extension !== fileName?.toUpperCase() ? extension.slice(0, 3) : "DOC";
}

function getStorageUsageLabel(totalBytes: number) {
  if (totalBytes <= 0) {
    return "No uploaded files yet";
  }

  const gib = totalBytes / 1024 / 1024 / 1024;
  if (gib >= 1) {
    return `Usage: ${gib.toFixed(2)} GB stored`;
  }

  const mib = totalBytes / 1024 / 1024;
  return `Usage: ${Math.max(0.01, mib).toFixed(2)} MB stored`;
}

async function getAdminDashboardData() {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const sevenDaysAgo = addDays(today, -6);
  const previousSevenDaysAgo = addDays(today, -13);
  const thirtyDaysAgo = addDays(today, -29);
  const previousThirtyDaysAgo = addDays(today, -59);

  const [
    totalUsers,
    currentUsers,
    previousUsers,
    totalResources,
    currentResources,
    previousResources,
    currentToolSessions,
    previousToolSessions,
    premiumUsers,
    currentPremiumUsers,
    previousPremiumUsers,
    pendingReviews,
    currentPendingReviews,
    previousPendingReviews,
    recentSubmissions,
    chartUsers,
    chartToolSessions,
    uploadedStorage,
    enabledTools,
    lastPayment,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null, createdAt: { gte: thirtyDaysAgo, lt: tomorrow } } }),
    prisma.user.count({ where: { deletedAt: null, createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo } } }),
    prisma.resource.count({ where: { deletedAt: null } }),
    prisma.resource.count({ where: { deletedAt: null, createdAt: { gte: thirtyDaysAgo, lt: tomorrow } } }),
    prisma.resource.count({ where: { deletedAt: null, createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo } } }),
    prisma.toolSession.count({ where: { deletedAt: null, createdAt: { gte: sevenDaysAgo, lt: tomorrow } } }),
    prisma.toolSession.count({ where: { deletedAt: null, createdAt: { gte: previousSevenDaysAgo, lt: sevenDaysAgo } } }),
    prisma.subscription.count({
      where: {
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] },
        plan: { tier: { in: [PlanTier.PRO, PlanTier.PREMIUM] } },
      },
    }),
    prisma.subscription.count({
      where: {
        createdAt: { gte: thirtyDaysAgo, lt: tomorrow },
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] },
        plan: { tier: { in: [PlanTier.PRO, PlanTier.PREMIUM] } },
      },
    }),
    prisma.subscription.count({
      where: {
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] },
        plan: { tier: { in: [PlanTier.PRO, PlanTier.PREMIUM] } },
      },
    }),
    prisma.resourceSubmission.count({
      where: {
        deletedAt: null,
        status: { in: [SubmissionStatus.SUBMITTED, SubmissionStatus.UNDER_REVIEW, SubmissionStatus.CHANGES_REQUESTED] },
      },
    }),
    prisma.resourceSubmission.count({
      where: {
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo, lt: tomorrow },
        status: { in: [SubmissionStatus.SUBMITTED, SubmissionStatus.UNDER_REVIEW, SubmissionStatus.CHANGES_REQUESTED] },
      },
    }),
    prisma.resourceSubmission.count({
      where: {
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        status: { in: [SubmissionStatus.SUBMITTED, SubmissionStatus.UNDER_REVIEW, SubmissionStatus.CHANGES_REQUESTED] },
      },
    }),
    prisma.resourceSubmission.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        submitter: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            studentProfile: {
              select: {
                department: { select: { name: true } },
                level: { select: { name: true } },
              },
            },
          },
        },
        files: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { fileName: true },
        },
      },
    }),
    prisma.user.findMany({
      where: { deletedAt: null, createdAt: { gte: sevenDaysAgo, lt: tomorrow } },
      select: { createdAt: true },
    }),
    prisma.toolSession.findMany({
      where: {
        deletedAt: null,
        createdAt: { gte: sevenDaysAgo, lt: tomorrow },
        status: { not: ToolSessionStatus.DRAFT },
      },
      select: { createdAt: true },
    }),
    prisma.uploadedDocument.aggregate({
      where: { deletedAt: null },
      _sum: { sizeBytes: true },
    }),
    prisma.tool.count({ where: { isEnabled: true } }),
    prisma.payment.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
  ]);

  const userCountsByDay = new Map<string, number>();
  const toolCountsByDay = new Map<string, number>();

  for (const user of chartUsers) {
    const key = startOfDay(user.createdAt).toISOString();
    userCountsByDay.set(key, (userCountsByDay.get(key) ?? 0) + 1);
  }

  for (const session of chartToolSessions) {
    const key = startOfDay(session.createdAt).toISOString();
    toolCountsByDay.set(key, (toolCountsByDay.get(key) ?? 0) + 1);
  }

  const activityData = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(sevenDaysAgo, index);
    const key = startOfDay(day).toISOString();

    return {
      label: dayFormatter.format(day),
      newUsers: userCountsByDay.get(key) ?? 0,
      toolUsage: toolCountsByDay.get(key) ?? 0,
    };
  });

  return {
    stats: [
      {
        label: "Total Users",
        value: formatNumber(totalUsers),
        delta: formatPercentDelta(currentUsers, previousUsers),
        up: currentUsers >= previousUsers,
        sub: "vs last month",
        icon: Users,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Resources",
        value: formatNumber(totalResources),
        delta: formatPercentDelta(currentResources, previousResources),
        up: currentResources >= previousResources,
        sub: "vs last month",
        icon: BookOpen,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "AI Tool Usage",
        value: formatNumber(currentToolSessions),
        delta: formatPercentDelta(currentToolSessions, previousToolSessions),
        up: currentToolSessions >= previousToolSessions,
        sub: "this week",
        icon: Wrench,
        iconBg: "bg-indigo-500/10 border-indigo-500/20 text-indigo-300",
      },
      {
        label: "Premium Users",
        value: formatNumber(premiumUsers),
        delta: formatPercentDelta(currentPremiumUsers, previousPremiumUsers),
        up: currentPremiumUsers >= previousPremiumUsers,
        sub: "vs last month",
        icon: Crown,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Pending Reviews",
        value: formatNumber(pendingReviews),
        delta: formatPercentDelta(currentPendingReviews, previousPendingReviews),
        up: currentPendingReviews <= previousPendingReviews,
        sub: "needs attention",
        icon: ClipboardList,
        iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
      },
    ],
    activityData,
    recentSubmissions: recentSubmissions.map((submission) => {
      const submitterName =
        [submission.submitter.firstName, submission.submitter.lastName]
          .filter(Boolean)
          .join(" ") || submission.submitter.email;
      const role =
        submission.submitter.studentProfile?.department?.name ??
        submission.submitter.studentProfile?.level?.name ??
        "Student";
      const ext = getFileExtension(submission.files[0]?.fileName ?? submission.title);

      return {
        id: submission.id,
        title: submission.title,
        user: submitterName,
        role,
        type: formatResourceType(submission.type),
        time: formatRelativeTime(submission.createdAt),
        status: formatSubmissionStatus(submission.status),
        ext,
        extBg:
          ext === "ZIP"
            ? "bg-blue-500/10 border-blue-500/20 text-blue-300"
            : "bg-rose-500/10 border-rose-500/20 text-rose-300",
        typeBg: "bg-violet-500/10 border-violet-500/20 text-violet-200",
        statusBg: getSubmissionStatusTone(submission.status),
      };
    }),
    systemStatus: [
      { name: "Database", sub: "Connected and serving live data", icon: Database },
      { name: "AI Services", sub: `${formatNumber(enabledTools)} enabled tools`, icon: BrainCircuit },
      {
        name: "File Storage",
        sub: getStorageUsageLabel(uploadedStorage._sum.sizeBytes ?? 0),
        icon: HardDrive,
      },
      {
        name: "Payment Gateway",
        sub: lastPayment
          ? `Last payment: ${formatRelativeTime(lastPayment.createdAt)}`
          : "No payments recorded",
        icon: CreditCard,
      },
    ],
  };
}

export default async function AdminDashboardPage() {
  const [admin, dashboard] = await Promise.all([
    requireAdminUser(),
    getAdminDashboardData(),
  ]);
  const adminName =
    [admin.firstName, admin.lastName].filter(Boolean).join(" ") || "Admin";

  return (
    <div className="mx-auto w-full max-w-[1180px] space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.03em] text-slate-50">
            Welcome back, {adminName}
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Here&apos;s what&apos;s happening with your campus platform today.
          </p>
        </div>
        <AdminDashboardClock />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-5">
        {dashboard.stats.map((s) => (
          <article
            key={s.label}
            className="group relative overflow-hidden rounded-[16px] border border-white/[0.06] bg-[linear-gradient(180deg,#0f172a_0%,#0b1120_100%)] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.18)] transition hover:-translate-y-[1px] hover:border-violet-400/20"
          >
            <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-violet-500/10 blur-2xl group-hover:bg-violet-500/15" />
            <div className="flex items-start justify-between">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">
                {s.label}
              </p>
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-[8px] border ${s.iconBg}`}
              >
                <s.icon className="h-3.5 w-3.5" strokeWidth={2} />
              </div>
            </div>
            <div className="mt-2.5 flex items-end justify-between">
              <h3 className="text-[22px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                {s.value}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  s.up
                    ? "bg-emerald-500/10 text-emerald-300"
                    : "bg-amber-500/10 text-amber-300"
                }`}
              >
                {s.up ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {s.delta}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">{s.sub}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.55fr)_minmax(360px,0.9fr)]">
        <AdminPlatformActivityChart data={dashboard.activityData} />
        <div className="grid items-stretch gap-4 md:grid-cols-2 2xl:grid-cols-1">
          <section className="flex h-full flex-col rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
            <div className="flex items-center justify-between border-b border-[#1a2238] px-4 py-3">
              <div>
                <h2 className="text-[13px] font-bold text-slate-50">Quick Actions</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Frequently used tasks</p>
              </div>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-2.5 p-3 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-2">
              {quickActions.map((a) => (
                <Link
                  key={a.label}
                  href={a.href}
                  className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-[12px] border border-[#1f2942] bg-[#111935] px-2.5 py-3 text-center transition hover:border-[#384979] hover:bg-[#131d3d]"
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-[9px] border ${a.iconBg}`}>
                    <a.icon size={14} strokeWidth={2} />
                  </div>
                  <span className="max-w-[9rem] text-[10.5px] font-medium leading-[1.35] text-slate-400">{a.label}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="flex h-full flex-col rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
            <div className="flex flex-col gap-2 border-b border-[#1a2238] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-[13px] font-bold text-slate-50">System Status</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Core services and infrastructure</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live Data
              </span>
            </div>
            <div className="grid flex-1 gap-2 p-3 sm:grid-cols-2 2xl:grid-cols-1">
              {dashboard.systemStatus.map((s) => (
                <div key={s.name} className="flex min-w-0 items-center gap-3 rounded-[12px] border border-[#1f2942] bg-[#111935] px-3.5 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-violet-500/16 bg-violet-500/10 text-violet-300">
                    <s.icon size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-slate-100">{s.name}</div>
                    <div className="truncate text-[11px] text-slate-500">{s.sub}</div>
                  </div>
                  <span className="hidden shrink-0 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 sm:inline-flex 2xl:hidden">
                    Healthy
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="grid gap-4">
        <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
          <div className="flex items-center justify-between border-b border-[#1a2238] px-5 py-3.5">
            <div>
              <h2 className="text-[14px] font-bold text-slate-50">Recent Submissions</h2>
              <p className="mt-0.5 text-[12px] text-slate-500">Latest resource submissions awaiting review</p>
            </div>
            <Link href="/admin/submissions" className="inline-flex items-center gap-1 text-[12px] text-violet-300 transition hover:text-violet-200">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          <div className="p-3.5">
            <div className="no-scrollbar overflow-x-auto rounded-[12px] border border-[#1a2238] bg-[#111935]">
              <table className="w-full min-w-[700px] border-collapse">
                <thead>
                  <tr>
                    {["Title", "Type", "Submitted", "Status", ""].map((h) => (
                      <th key={h} className="border-b border-[#1a2238] px-3.5 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.08em] text-[#2d4060]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dashboard.recentSubmissions.length > 0 ? (
                    dashboard.recentSubmissions.map((r) => (
                      <tr key={r.id} className="border-b border-[#1a2238] transition last:border-0 hover:bg-white/[0.015]">
                        <td className="px-3.5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border ${r.extBg}`}>
                              {r.ext === "ZIP" ? <Archive size={12} /> : <FileText size={12} />}
                            </div>
                            <div className="min-w-0">
                              <span className="block max-w-[260px] truncate text-[12px] font-medium text-slate-100">{r.title}</span>
                              <span className="block max-w-[260px] truncate text-[10.5px] text-slate-500">
                                {r.user} - {r.role}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3.5 py-3">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[9px] font-medium ${r.typeBg}`}>{r.type}</span>
                        </td>
                        <td className="px-3.5 py-3 font-mono text-[11px] text-slate-500">
                          {r.time}
                        </td>
                        <td className="px-3.5 py-3">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${r.statusBg}`}>{r.status}</span>
                        </td>
                        <td className="px-3.5 py-3 text-right">
                          <button className="text-[#2d4060] transition hover:text-slate-300">
                            <MoreVertical size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-3.5 py-8 text-center text-[12px] text-slate-500">
                        No resource submissions have been created yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
