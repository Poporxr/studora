import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth/current-user";
import { getAdminEmailSetupIssue } from "@/lib/admin-email-config";
import { AdminUpdateActions } from "../../_components/updates/AdminUpdateActions";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function date(value: Date | null) {
  return value ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(value) : "—";
}

export default async function AdminUpdateDetail({ params, searchParams }: {
  params: Promise<{ messageId: string }>;
  searchParams: Promise<{ page?: string; failed?: string }>;
}) {
  await requireAdminUser();
  const { messageId } = await params;
  if (!z.string().uuid().safeParse(messageId).success) notFound();
  const query = await searchParams;
  const page = Math.max(1, Math.min(100_000, Number.parseInt(query.page ?? "1", 10) || 1));
  const failed = query.failed === "1";
  const message = await prisma.adminMessage.findFirst({ where: { id: messageId, deletedAt: null } });
  if (!message) notFound();
  const where = { messageId, ...(failed ? { status: "FAILED" as const } : {}) };
  const [recipients, count, pending, total, emailSent, emailFailed, delivered, read] = await Promise.all([
    prisma.adminMessageRecipient.findMany({ where, orderBy: [{ createdAt: "asc" }, { id: "asc" }], skip: (page - 1) * 50, take: 50 }),
    prisma.adminMessageRecipient.count({ where }),
    prisma.adminMessageRecipient.count({ where: { messageId, status: "PENDING" } }),
    prisma.adminMessageRecipient.count({ where: { messageId } }),
    prisma.adminMessageRecipient.count({ where: { messageId, emailSentAt: { not: null } } }),
    prisma.adminMessageRecipient.count({ where: { messageId, emailFailedAt: { not: null } } }),
    prisma.adminMessageRecipient.count({ where: { messageId, deliveredAt: { not: null } } }),
    prisma.adminMessageRecipient.count({ where: { messageId, readAt: { not: null } } }),
  ]);
  const emailIssue = getAdminEmailSetupIssue();
  const base = `/admin/updates/${messageId}`;
  const panel = "rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-5";
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4 text-slate-200">
      <Link href="/admin/updates" className="text-sm text-indigo-300">← All updates</Link>
      <section className={panel}>
        <p className="text-xs text-slate-400">{message.status} · {message.channel} · {message.audience.replaceAll("_", " ")}</p>
        <h1 className="mt-2 break-words text-2xl font-semibold">{message.title}</h1>
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">{message.body}</p>
        <p className="mt-4 text-xs text-slate-400">Created {date(message.createdAt)} · Scheduled {date(message.scheduledFor)} · Finished {date(message.sentAt)} (Lagos time)</p>
        {message.actionUrl && <p className="mt-2 break-all text-xs text-slate-400">Action URL: {message.actionUrl}</p>}
        {message.failureReason && <p role="alert" className="mt-3 text-sm text-rose-300">{message.failureReason}</p>}
      </section>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[["Recipients", total], ["Pending", pending], ["Emails accepted", emailSent], ["Email failures", emailFailed], ["In-app delivered", delivered], ["In-app read", read]].map(([label, value]) => (
          <div key={label} className={panel}><p className="text-xs text-slate-400">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>
        ))}
      </section>
      <section className={`${panel} space-y-3`}>
        <h2 className="font-semibold">Delivery controls</h2>
        {total > 0 && <div><p className="mb-2 text-xs text-slate-400">{total - pending} of {total} recipients processed (including failures)</p><progress aria-label="Recipients processed" className="h-2 w-full accent-indigo-500" max={total} value={total - pending} /></div>}
        {emailIssue && (message.channel === "EMAIL" || message.channel === "BOTH") && <p className="text-sm text-amber-200">{emailIssue}</p>}
        <p className="text-sm text-slate-400">Email accepted means Resend accepted the request, not confirmed inbox delivery. See Resend for bounces and delivery events. Retries skip channels already recorded as successful.</p>
        <p className="text-sm text-slate-400">Send now starts immediately. Scheduled delivery and remaining batches use the existing QStash service when configured. The daily cron at 09:00 Lagos time stays as a fallback; it does not provide precise scheduling.</p>
        <p className="text-xs text-amber-200">Before retrying an interrupted send older than 24 hours, check Resend: its duplicate-send protection expires after 24 hours. Active workers can be recovered after 15 minutes.</p>
        <AdminUpdateActions id={message.id} status={message.status} />
      </section>
      <section className={panel}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Recipient report ({count})</h2><Link className="text-sm text-indigo-300" href={failed ? base : `${base}?failed=1`}>{failed ? "Show all recipients" : "Show failures only"}</Link></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="text-slate-400"><tr><th className="p-3">Recipient</th><th className="p-3">Status</th><th className="p-3">Email accepted</th><th className="p-3">In-app delivered</th><th className="p-3">Failure</th></tr></thead>
            <tbody>{recipients.map((recipient) => <tr key={recipient.id} className="border-t border-[#1c2740]"><td className="p-3">{recipient.recipientEmail ?? "No email"}</td><td className="p-3">{recipient.status}</td><td className="p-3">{date(recipient.emailSentAt)}</td><td className="p-3">{date(recipient.deliveredAt)}</td><td className="max-w-sm whitespace-pre-wrap break-words p-3 text-rose-300">{recipient.failureReason ?? "—"}</td></tr>)}</tbody>
          </table>
          {!recipients.length && <p className="py-6 text-sm text-slate-400">{total ? "No recipients match this filter." : "Recipients are resolved when delivery starts."}</p>}
        </div>
        <div className="mt-4 flex gap-4 text-sm text-indigo-300">
          {page > 1 && <Link href={`${base}?page=${page - 1}&failed=${failed ? 1 : 0}`}>Previous</Link>}
          <span className="text-slate-400">Page {page} of {Math.max(1, Math.ceil(count / 50))}</span>
          {page * 50 < count && <Link href={`${base}?page=${page + 1}&failed=${failed ? 1 : 0}`}>Next</Link>}
        </div>
      </section>
    </div>
  );
}
