"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, Clock3, RotateCcw, XCircle } from "lucide-react";

import {
  notifyModerationUser,
  retryModerationReview,
  updateModerationReviewDecision,
  type ModerationActionState,
} from "../actions";

const initialState: ModerationActionState = { message: "", ok: false };

function SubmitButton({ children, className, name, value }: { children: React.ReactNode; className: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return <button disabled={pending} name={name} value={value} className={`${className} disabled:cursor-wait disabled:opacity-55`}>{pending ? "Working..." : children}</button>;
}

function Result({ state }: { state: ModerationActionState }) {
  if (!state.message) return null;
  return <p role="status" className={`rounded-[10px] border px-3 py-2 text-[11.5px] ${state.ok ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-200" : "border-rose-500/20 bg-rose-500/10 text-rose-200"}`}>{state.message}</p>;
}

function RefreshOnSuccess({ state }: { state: ModerationActionState }) {
  const router = useRouter();
  useEffect(() => {
    if (state.ok) router.refresh();
  }, [router, state.ok]);
  return null;
}

export function AdminModerationControls({ canDecide, canRetry, finalLabel, reviewId }: { canDecide: boolean; canRetry: boolean; finalLabel: string | null; reviewId: string }) {
  const [decisionState, decisionAction] = useActionState(updateModerationReviewDecision, initialState);
  const [notifyState, notifyAction] = useActionState(notifyModerationUser, initialState);
  const [retryState, retryAction] = useActionState(retryModerationReview, initialState);

  return (
    <>
      <RefreshOnSuccess state={decisionState} />
      <RefreshOnSuccess state={retryState} />

      <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Decision</h2>
        {canDecide ? (
          <form action={decisionAction} className="mt-3 space-y-3">
            <input type="hidden" name="reviewId" value={reviewId} />
            <textarea name="note" maxLength={700} placeholder="Add a moderation note. Required for rejection or needs-review." className="min-h-[110px] w-full resize-none rounded-[12px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[13px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-indigo-500/40" />
            <p className="text-[11.5px] leading-5 text-slate-500">Removal and needs-review decisions automatically notify the user.</p>
            <Result state={decisionState} />
            <div className="grid gap-2">
              <SubmitButton name="decision" value="APPROVED" className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-emerald-500/20 bg-emerald-500/10 px-3 text-[12px] font-semibold text-emerald-100"><CheckCircle2 size={14} /> Approve</SubmitButton>
              <SubmitButton name="decision" value="NEEDS_REVIEW" className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-violet-500/20 bg-violet-500/10 px-3 text-[12px] font-semibold text-violet-100"><Clock3 size={14} /> Needs review</SubmitButton>
              <SubmitButton name="decision" value="REJECTED" className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-rose-500/20 bg-rose-500/10 px-3 text-[12px] font-semibold text-rose-100"><XCircle size={14} /> Reject</SubmitButton>
            </div>
          </form>
        ) : (
          <div className="mt-3 rounded-[12px] border border-[#25314d] bg-[#080d1a] px-3 py-3 text-[12.5px] text-slate-300">Final decision: <span className="font-semibold text-slate-100">{finalLabel}</span>. No further decision actions are available.</div>
        )}
      </section>

      <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">Send follow-up</h2>
        <form action={notifyAction} className="mt-3 space-y-3">
          <input type="hidden" name="reviewId" value={reviewId} />
          <textarea name="message" maxLength={500} placeholder="Send an additional moderation update to this student." className="min-h-[92px] w-full resize-none rounded-[12px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[13px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-indigo-500/40" />
          <Result state={notifyState} />
          <SubmitButton className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-sky-500/20 bg-sky-500/10 px-3 text-[12px] font-semibold text-sky-100"><Bell size={14} /> Send notification</SubmitButton>
        </form>
      </section>

      {canRetry ? (
        <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4">
          <form action={retryAction} className="space-y-3">
            <input type="hidden" name="reviewId" value={reviewId} />
            <Result state={retryState} />
            <SubmitButton className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-semibold text-slate-200 hover:border-indigo-500/30"><RotateCcw size={14} /> Retry Hive check</SubmitButton>
          </form>
        </section>
      ) : null}
    </>
  );
}
