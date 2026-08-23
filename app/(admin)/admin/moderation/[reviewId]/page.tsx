import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Bell, CheckCircle2, Clock3, FileText, History, RotateCcw, ShieldAlert, ShieldCheck, UserRound, XCircle } from "lucide-react";
import { ContentModerationStatus, ContentModerationTargetType } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";
import { notifyModerationUser, retryModerationReview, updateModerationReviewDecision } from "../actions";

export const dynamic = "force-dynamic";

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

function formatEnumLabel(value: string) {
  return value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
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

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-[18px] border border-[#1b2540] bg-[linear-gradient(180deg,rgba(13,19,38,0.96)_0%,rgba(8,13,28,0.98)_100%)] shadow-[0_18px_45px_rgba(0,0,0,0.2)] ${className}`}>{children}</section>;
}

function DetailTile({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-3.5"><p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">{label}</p><div className="mt-2 truncate text-[13px] font-semibold text-slate-100">{value}</div></div>;
}

function JsonBlock({ value }: { value: unknown }) {
  return <pre className="max-h-[360px] overflow-auto rounded-[13px] border border-[#1a2238] bg-[#050914] p-3 text-[11px] leading-5 text-slate-300">{JSON.stringify(value ?? {}, null, 2)}</pre>;
}

function isImageMimeType(value: string | null | undefined) {
  return Boolean(value?.toLowerCase().startsWith("image/"));
}

type ModerationReviewDetail = {
  resource: {
    description: string | null;
    files: { fileName: string; mimeType: string | null; url: string | null }[];
    pollOptions: { id: string; text: string }[];
    quizOptions: { id: string; isCorrect: boolean; text: string }[];
    title: string;
  } | null;
  uploadedDocument: {
    fileName: string;
    mimeType: string | null;
    processingStatus: string;
    url: string | null;
  } | null;
};

function TargetPreview({ review }: { review: ModerationReviewDetail }) {
  const resource = review.resource;
  const document = review.uploadedDocument;
  const imageFile = resource?.files.find((file) => isImageMimeType(file.mimeType));
  const imageUrl = document?.url ?? imageFile?.url ?? null;
  const file = imageFile ?? resource?.files[0] ?? null;

  return (
    <Panel className="p-4">
      <div className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-slate-50"><FileText size={16} /> Target preview</div>
      {imageUrl ? (
        <div className="relative mb-4 overflow-hidden rounded-[14px] border border-[#1a2238] bg-[#050914]">
          <Image src={imageUrl} alt="Moderation target upload" width={960} height={640} className="max-h-[520px] w-full object-contain" unoptimized />
        </div>
      ) : null}
      {resource ? (
        <div className="space-y-3">
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">Post title</p>
            <p className="mt-1 text-[14px] font-semibold text-slate-100">{resource.title}</p>
          </div>
          {resource.description ? (
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">Post text</p>
              <p className="mt-1 whitespace-pre-wrap rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-3 text-[13px] leading-6 text-slate-200">{resource.description}</p>
            </div>
          ) : null}
          {resource.pollOptions.length > 0 ? (
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">Poll options</p>
              <div className="mt-2 space-y-1.5">{resource.pollOptions.map((option) => <div key={option.id} className="rounded-[11px] border border-[#1a2238] bg-[#0b1120]/68 px-3 py-2 text-[12.5px] text-slate-200">{option.text}</div>)}</div>
            </div>
          ) : null}
          {resource.quizOptions.length > 0 ? (
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">Quiz options</p>
              <div className="mt-2 space-y-1.5">{resource.quizOptions.map((option) => <div key={option.id} className="flex items-center justify-between gap-3 rounded-[11px] border border-[#1a2238] bg-[#0b1120]/68 px-3 py-2 text-[12.5px] text-slate-200"><span>{option.text}</span>{option.isCorrect ? <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-200">Correct</span> : null}</div>)}</div>
            </div>
          ) : null}
          {file && !imageUrl ? <DetailTile label="Uploaded file" value={`${file.fileName} - ${file.mimeType ?? "unknown type"}`} /> : null}
        </div>
      ) : document ? (
        <div className="space-y-3">
          <DetailTile label="File name" value={document.fileName} />
          <DetailTile label="MIME type" value={document.mimeType ?? "Unknown"} />
          <DetailTile label="Processing status" value={formatEnumLabel(document.processingStatus)} />
        </div>
      ) : <p className="text-[12.5px] text-slate-500">No target content is attached to this moderation review.</p>}
    </Panel>
  );
}

export default async function AdminModerationDetailPage({ params }: { params: Promise<{ reviewId: string }> }) {
  const { reviewId } = await params;
  const review = await prisma.contentModerationReview.findUnique({
    where: { id: reviewId },
    include: {
      resource: { include: { files: { orderBy: { sortOrder: "asc" } }, pollOptions: { orderBy: { sortOrder: "asc" } }, quizOptions: { orderBy: { sortOrder: "asc" } }, author: { select: { email: true, firstName: true, id: true, lastName: true, status: true, username: true } } } },
      uploadedDocument: { include: { owner: { select: { email: true, firstName: true, id: true, imageUrl: true, lastName: true, status: true, username: true } } } },
      user: { select: { email: true, firstName: true, id: true, lastName: true, status: true, username: true } },
      violationEvents: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!review) notFound();

  const user = review.user ?? review.resource?.author ?? review.uploadedDocument?.owner ?? null;
  const userName = formatUserName(user);
  const targetTitle = review.resource?.title ?? review.uploadedDocument?.fileName ?? "Moderation target";
  const targetHref = review.resourceId ? `/admin/resources/${review.resourceId}` : review.uploadedDocument?.ownerId ? `/admin/users/${review.uploadedDocument.ownerId}` : null;

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <AdminBackButton className="mb-3 inline-flex items-center gap-2 text-[12px] font-medium text-slate-500 transition hover:text-slate-200" />
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[24px] font-semibold tracking-[-0.03em] text-slate-50">{targetTitle}</h1>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] ${statusTone(review.status)}`}>{formatEnumLabel(review.status)}</span>
          </div>
          <p className="mt-1.5 text-[13px] text-slate-400">{targetLabel(review.targetType)} moderation review - {review.provider}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/moderation" className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"><ShieldCheck size={14} /> Queue</Link>
          {targetHref ? <Link href={targetHref} className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"><FileText size={14} /> Target</Link> : null}
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <DetailTile label="Decision" value={review.decision ? formatEnumLabel(review.decision) : "Not decided"} />
        <DetailTile label="Policy" value={review.policyCategory ? formatEnumLabel(review.policyCategory) : "No violation"} />
        <DetailTile label="Score / Points" value={`${review.score?.toFixed(2) ?? "--"} / ${review.points}`} />
        <DetailTile label="Reviewed" value={review.reviewedAt ? dateTimeFormatter.format(review.reviewedAt) : "Pending"} />
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Panel className="p-4">
            <div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-[#26314f] bg-[#0b1120] text-slate-300"><ShieldAlert size={16} /></span><div><h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Review context</h2><p className="mt-1 text-[12px] leading-5 text-slate-500">{review.reason || "No moderation reason recorded."}</p></div></div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <DetailTile label="Target type" value={formatEnumLabel(review.targetType)} />
              <DetailTile label="Target id" value={review.targetId} />
              <DetailTile label="Provider task" value={review.providerTaskId ?? "Not available"} />
              <DetailTile label="Created" value={dateTimeFormatter.format(review.createdAt)} />
            </div>
          </Panel>

          <TargetPreview review={review} />

          <Panel className="p-4">
            <div className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-slate-50"><History size={16} /> Hive metadata</div>
            <JsonBlock value={review.metadata} />
          </Panel>

          <Panel className="p-4">
            <div className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-slate-50"><AlertTriangle size={16} /> Violation events</div>
            {review.violationEvents.length > 0 ? <div className="space-y-2">{review.violationEvents.map((event) => <div key={event.id} className="rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[12.5px] font-semibold text-slate-100">{formatEnumLabel(event.category)} - {event.points} pts</p><span className="text-[11px] text-slate-500">{dateTimeFormatter.format(event.createdAt)}</span></div><p className="mt-1 text-[12px] text-slate-500">{formatEnumLabel(event.action)} - expires {dateTimeFormatter.format(event.expiresAt)}</p>{event.reason ? <p className="mt-2 text-[12.5px] leading-5 text-slate-300">{event.reason}</p> : null}</div>)}</div> : <p className="text-[12.5px] text-slate-500">No violation events are attached to this review.</p>}
          </Panel>
        </div>

        <aside className="space-y-4">
          <Panel className="p-4">
            <div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-[12px] font-semibold text-slate-900">{initials(userName)}</span><div className="min-w-0"><p className="truncate text-[13px] font-semibold text-slate-100">{userName}</p><p className="truncate text-[11px] text-slate-500">{user?.email ?? "No account"}</p></div></div>
            {user ? <Link href={`/admin/users/${user.id}`} className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-semibold text-slate-200 hover:border-indigo-500/30"><UserRound size={14} /> View user</Link> : null}
          </Panel>

          <Panel className="p-4">
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Decision</h2>
            <form action={updateModerationReviewDecision} className="mt-3 space-y-3">
              <input type="hidden" name="reviewId" value={review.id} />
              <textarea name="note" maxLength={700} placeholder="Add a moderation note. Required for rejection or needs-review." className="min-h-[110px] w-full resize-none rounded-[12px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[13px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-indigo-500/40" />
              <label className="flex items-center gap-2 text-[12px] text-slate-400"><input type="checkbox" name="notifyUser" className="h-4 w-4 rounded border-[#25314d] bg-[#080d1a]" /> Notify on removal or review</label>
              <div className="grid gap-2">
                <button name="decision" value="APPROVED" className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-emerald-500/20 bg-emerald-500/10 px-3 text-[12px] font-semibold text-emerald-100"><CheckCircle2 size={14} /> Approve</button>
                <button name="decision" value="NEEDS_REVIEW" className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-violet-500/20 bg-violet-500/10 px-3 text-[12px] font-semibold text-violet-100"><Clock3 size={14} /> Needs review</button>
                <button name="decision" value="REJECTED" className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-rose-500/20 bg-rose-500/10 px-3 text-[12px] font-semibold text-rose-100"><XCircle size={14} /> Reject</button>
              </div>
            </form>
          </Panel>

          <Panel className="p-4">
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Notify</h2>
            <form action={notifyModerationUser} className="mt-3 space-y-3">
              <input type="hidden" name="reviewId" value={review.id} />
              <textarea name="message" maxLength={500} placeholder="Send a moderation update to this student." className="min-h-[92px] w-full resize-none rounded-[12px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[13px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-indigo-500/40" />
              <button className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-sky-500/20 bg-sky-500/10 px-3 text-[12px] font-semibold text-sky-100"><Bell size={14} /> Send notification</button>
            </form>
          </Panel>

          <Panel className="p-4">
            <form action={retryModerationReview}>
              <input type="hidden" name="reviewId" value={review.id} />
              <button className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-semibold text-slate-200 hover:border-indigo-500/30"><RotateCcw size={14} /> Retry Hive check</button>
            </form>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

