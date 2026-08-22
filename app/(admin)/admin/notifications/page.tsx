import Link from "next/link";
import { Bell, CheckCircle2, Send, Smartphone, TriangleAlert, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function StatCard({
  href,
  icon: Icon,
  label,
  sub,
  value,
}: {
  href?: string;
  icon: LucideIcon;
  label: string;
  sub: string;
  value: string;
}) {
  const content = (
    <div className="rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20">
      <div className="flex items-start justify-between gap-2">
        <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
          {label}
        </p>
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-violet-500/20 bg-violet-500/10 text-violet-300">
          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
        </div>
      </div>
      <h3 className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
        {value}
      </h3>
      <p className="mt-1 text-[10.5px] text-slate-500">{sub}</p>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

export default async function AdminNotificationsPage() {
  const [
    activeTokens,
    disabledTokens,
    usersWithTokens,
    pushSentNotifications,
    pushFailedNotifications,
    queuedPushMessages,
  ] = await Promise.all([
    prisma.mobilePushToken.count({ where: { enabled: true } }),
    prisma.mobilePushToken.count({ where: { enabled: false } }),
    prisma.mobilePushToken.groupBy({
      by: ["userId"],
      where: { enabled: true },
    }),
    prisma.notification.count({ where: { pushSentAt: { not: null } } }),
    prisma.notification.count({ where: { pushFailedAt: { not: null } } }),
    prisma.adminMessage.count({
      where: { channel: "PUSH", deletedAt: null, status: { in: ["QUEUED", "SENDING", "SCHEDULED"] } },
    }),
  ]);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Notifications
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Monitor mobile push readiness and create targeted notification broadcasts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/updates?compose=1"
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
          >
            <Send className="h-4 w-4" />
            Create broadcast
          </Link>
          <Link
            href="/admin/updates?channel=PUSH"
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-200 transition hover:border-indigo-500/25"
          >
            <Smartphone className="h-4 w-4" />
            Push history
          </Link>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            icon={Smartphone}
            label="Active Tokens"
            sub="devices eligible for push"
            value={formatNumber(activeTokens)}
          />
          <StatCard
            icon={Users}
            label="Reachable Students"
            sub="users with at least one active token"
            value={formatNumber(usersWithTokens.length)}
          />
          <StatCard
            icon={TriangleAlert}
            label="Disabled Tokens"
            sub="invalidated or manually disabled"
            value={formatNumber(disabledTokens)}
          />
          <StatCard
            href="/admin/updates?channel=PUSH"
            icon={CheckCircle2}
            label="Push Sent"
            sub="notifications with push success"
            value={formatNumber(pushSentNotifications)}
          />
          <StatCard
            icon={TriangleAlert}
            label="Push Failures"
            sub="notifications with push failure"
            value={formatNumber(pushFailedNotifications)}
          />
          <StatCard
            href="/admin/updates?channel=PUSH&status=QUEUED"
            icon={Bell}
            label="Queued Push"
            sub="broadcasts waiting or sending"
            value={formatNumber(queuedPushMessages)}
          />
        </div>
      </section>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <h2 className="text-[15px] font-semibold text-slate-50">Controls</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <Link
            href="/admin/updates?compose=1"
            className="rounded-[13px] border border-[#25314d] bg-[#0b1120] px-4 py-3 transition hover:border-indigo-500/25"
          >
            <p className="text-[13px] font-semibold text-slate-100">Create targeted broadcast</p>
            <p className="mt-1 text-[12px] leading-5 text-slate-500">
              Choose Push or Both as the delivery channel, then target all students,
              a school group, or selected students.
            </p>
          </Link>
          <Link
            href="/admin/settings"
            className="rounded-[13px] border border-[#25314d] bg-[#0b1120] px-4 py-3 transition hover:border-indigo-500/25"
          >
            <p className="text-[13px] font-semibold text-slate-100">Review notification settings</p>
            <p className="mt-1 text-[12px] leading-5 text-slate-500">
              Keep global notification preferences, email delivery, and push credentials aligned.
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
