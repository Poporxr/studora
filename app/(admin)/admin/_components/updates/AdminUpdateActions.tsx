"use client";

import Link from "next/link";
import { useActionState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { manageAdminMessage } from "../../updates/actions";

export function AdminUpdateActions({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(manageAdminMessage, { message: "" });
  const [refreshing, refresh] = useTransition();
  const router = useRouter();
  const active = status === "QUEUED" || status === "SENDING" || status === "SCHEDULED";
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !pending && !refreshing) refresh(() => router.refresh());
    }, status === "SCHEDULED" ? 30_000 : 5_000);
    return () => window.clearInterval(timer);
  }, [active, pending, refreshing, router, status]);
  const button = "rounded-full border border-[#25314d] px-4 py-2 text-sm text-slate-200 hover:bg-white/5 disabled:opacity-50";
  return (
    <div className="space-y-3">
      {active && <p className="text-xs text-indigo-300" role="status">Live monitoring · refreshes {status === "SCHEDULED" ? "every 30 seconds" : "every 5 seconds"} while this tab is visible</p>}
      <form action={action} onSubmit={(event) => {
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (submitter?.value !== "duplicate" && !window.confirm("Apply this action? Sending or retrying may deliver messages to real recipients.")) event.preventDefault();
      }}>
        <input type="hidden" name="id" value={id} />
        <fieldset disabled={pending} className="flex flex-wrap items-center gap-2 disabled:opacity-60">
          {status === "DRAFT" && <button name="intent" value="send" className={button}>Queue & send</button>}
          {(status === "QUEUED" || status === "SENDING") && <button name="intent" value="process" className={button}>Process next batch</button>}
          {(status === "FAILED" || status === "SENT") && <button name="intent" value="retry" className={button}>Retry failed recipients</button>}
          {(status === "DRAFT" || status === "QUEUED" || status === "SCHEDULED") && <button name="intent" value="cancel" className={button}>Cancel remaining delivery</button>}
          <button name="intent" value="duplicate" className={button}>Duplicate as draft</button>
          {(status === "SENT" || status === "FAILED" || status === "CANCELED") && <button name="intent" value="archive" className={button}>Archive</button>}
          {pending && <Loader2 aria-label="Working" className="h-4 w-4 animate-spin" />}
        </fieldset>
      </form>
      <button type="button" className={button} disabled={refreshing || pending} onClick={() => refresh(() => router.refresh())}>{refreshing ? "Refreshing…" : "Refresh report"}</button>
      {state.message && <p role="status" className={`text-sm ${state.error ? "text-rose-300" : "text-emerald-300"}`}>{state.message} {state.href && <Link className="underline" href={state.href}>Open draft</Link>}</p>}
    </div>
  );
}
