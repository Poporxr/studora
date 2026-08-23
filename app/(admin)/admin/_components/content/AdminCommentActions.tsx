"use client";

import { useState, useTransition } from "react";
import { Flag, Trash2, UserX } from "lucide-react";

import { moderateAdminComment } from "../../content-actions";

export function AdminCommentActions({ commentId, resourceId }: { commentId: string; resourceId: string }) {
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ message: string; ok: boolean } | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(action: "DELETE" | "FLAG" | "REMOVE") {
    const formData = new FormData();
    formData.set("action", action);
    formData.set("commentId", commentId);
    formData.set("resourceId", resourceId);
    formData.set("note", note);
    startTransition(async () => {
      try {
        setResult(await moderateAdminComment(formData));
      } catch {
        setResult({ message: "The comment action failed. Try again.", ok: false });
      }
    });
  }

  return (
    <div className="mt-3 space-y-2">
      <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} placeholder="Reason for this action" className="h-9 w-full rounded-[9px] border border-[#25314d] bg-[#080d1a] px-3 text-[12px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-indigo-500/40" />
      <div className="flex flex-wrap gap-2">
        <button type="button" title="Remove comment" disabled={pending} onClick={() => submit("REMOVE")} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-amber-500/20 bg-amber-500/10 px-2.5 text-[11px] font-semibold text-amber-100 disabled:opacity-50"><UserX size={13} /> Remove</button>
        <button type="button" title="Flag and hide comment" disabled={pending} onClick={() => submit("FLAG")} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-violet-500/20 bg-violet-500/10 px-2.5 text-[11px] font-semibold text-violet-100 disabled:opacity-50"><Flag size={13} /> Flag</button>
        <button type="button" title="Delete comment" disabled={pending} onClick={() => submit("DELETE")} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-rose-500/20 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-100 disabled:opacity-50"><Trash2 size={13} /> Delete</button>
      </div>
      {result ? <p role="status" className={`text-[11.5px] ${result.ok ? "text-emerald-300" : "text-rose-300"}`}>{result.message}</p> : null}
    </div>
  );
}
