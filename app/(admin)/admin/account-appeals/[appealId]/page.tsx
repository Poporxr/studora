import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountAppealStatus } from "@/app/generated/prisma/client";
import { AlertTriangle, CheckCircle2, Clock3, ShieldQuestion, UserRound, XCircle } from "lucide-react";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";
import { updateAccountAppeal } from "../actions";

export const dynamic = "force-dynamic";

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

function formatEnumLabel(value: string) {
  return value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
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

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-[18px] border border-[#1b2540] bg-[linear-gradient(180deg,rgba(13,19,38,0.96)_0%,rgba(8,13,28,0.98)_100%)] shadow-[0_18px_45px_rgba(0,0,0,0.2)] ${className}`}>{children}</section>;
}

function DetailTile({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-3.5"><p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">{label}</p><div className="mt-2 truncate text-[13px] font-semibold text-slate-100">{value}</div></div>;
}

export default async function AdminAccountAppealDetailPage({ params }: { params: Promise<{ appealId: string }> }) {
  const { appealId } = await params;
  const appeal = await prisma.accountAppeal.findUnique({
    where: { id: appealId },
    include: {
      reviewedBy: { select: { email: true, firstName: true, id: true, lastName: true } },
      user: {
        include: {
          _count: { select: { authoredResources: true, violationEvents: true } },
          violationEvents: { orderBy: { createdAt: "desc" }, take: 8 },
        },
      },
    },
  });

  if (!appeal) notFound();

  const userName = formatName(appeal.user);
  const activePoints = appeal.user.violationEvents.filter((event) => event.expiresAt > new Date()).reduce((sum, event) => sum + event.points, 0);

  return <div className="mx-auto w-full max-w-[1240px] space-y-4">
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between"><div className="min-w-0"><AdminBackButton className="mb-3 inline-flex items-center gap-2 text-[12px] font-medium text-slate-500 transition hover:text-slate-200" /><div className="flex flex-wrap items-center gap-2"><h1 className="truncate text-[24px] font-semibold tracking-[-0.03em] text-slate-50">Appeal from {userName}</h1><span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] ${statusTone(appeal.status)}`}>{formatEnumLabel(appeal.status)}</span></div><p className="mt-1.5 text-[13px] text-slate-400">Submitted {dateTimeFormatter.format(appeal.createdAt)}</p></div><div className="flex flex-wrap gap-2"><Link href="/admin/account-appeals" className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"><ShieldQuestion size={14} /> Appeals</Link><Link href={`/admin/users/${appeal.user.id}`} className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"><UserRound size={14} /> User</Link></div></div>

    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><DetailTile label="User status" value={formatEnumLabel(appeal.user.status)} /><DetailTile label="Active score" value={`${activePoints} points`} /><DetailTile label="Violations" value={appeal.user._count.violationEvents} /><DetailTile label="Reviewed" value={appeal.reviewedAt ? dateTimeFormatter.format(appeal.reviewedAt) : "Pending"} /></section>

    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]"><div className="space-y-4"><Panel className="p-4"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-[#26314f] bg-[#0b1120] text-slate-300"><AlertTriangle size={16} /></span><div><h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Suspension reason</h2><p className="mt-1 whitespace-pre-wrap text-[13px] leading-6 text-slate-300">{appeal.reasonSnapshot || "No suspension reason snapshot was captured."}</p></div></div></Panel><Panel className="p-4"><h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Student appeal</h2><p className="mt-3 whitespace-pre-wrap text-[13px] leading-6 text-slate-300">{appeal.message}</p></Panel><Panel className="p-4"><h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Recent violation history</h2>{appeal.user.violationEvents.length > 0 ? <div className="mt-3 space-y-2">{appeal.user.violationEvents.map((event) => <div key={event.id} className="rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[12.5px] font-semibold text-slate-100">{formatEnumLabel(event.category)} · {event.points} pts</p><span className="text-[11px] text-slate-500">{dateTimeFormatter.format(event.createdAt)}</span></div><p className="mt-1 text-[12px] text-slate-500">{formatEnumLabel(event.action)} · expires {dateTimeFormatter.format(event.expiresAt)}</p>{event.reason ? <p className="mt-2 text-[12.5px] leading-5 text-slate-300">{event.reason}</p> : null}</div>)}</div> : <p className="mt-2 text-[12.5px] text-slate-500">No violation events are recorded for this user.</p>}</Panel></div>

    <aside className="space-y-4"><Panel className="p-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-[12px] font-semibold text-slate-900">{initials(userName)}</span><div className="min-w-0"><p className="truncate text-[13px] font-semibold text-slate-100">{userName}</p><p className="truncate text-[11px] text-slate-500">{appeal.user.email}</p></div></div><Link href={`/admin/users/${appeal.user.id}`} className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-semibold text-slate-200 hover:border-indigo-500/30"><UserRound size={14} /> View user profile</Link></Panel><Panel className="p-4"><h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Review decision</h2><form action={updateAccountAppeal} className="mt-3 space-y-3"><input type="hidden" name="appealId" value={appeal.id} /><textarea name="note" maxLength={500} placeholder="Explain the decision before accepting or rejecting." defaultValue={appeal.resolutionNote ?? ""} className="min-h-[110px] w-full resize-none rounded-[12px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[13px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-indigo-500/40" /><div className="grid gap-2"><button name="status" value={AccountAppealStatus.REVIEWING} className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-sky-500/20 bg-sky-500/10 px-3 text-[12px] font-semibold text-sky-100"><Clock3 size={14} /> Mark reviewing</button><button name="status" value={AccountAppealStatus.ACCEPTED} className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-emerald-500/20 bg-emerald-500/10 px-3 text-[12px] font-semibold text-emerald-100"><CheckCircle2 size={14} /> Accept and restore</button><button name="status" value={AccountAppealStatus.REJECTED} className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-rose-500/20 bg-rose-500/10 px-3 text-[12px] font-semibold text-rose-100"><XCircle size={14} /> Reject appeal</button></div></form></Panel></aside></div>
  </div>;
}

