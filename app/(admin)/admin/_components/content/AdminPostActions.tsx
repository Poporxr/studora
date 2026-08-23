"use client";

import { useState, useTransition } from "react";
import { Flag, Trash2, UserX } from "lucide-react";

import { moderateAdminPost } from "../../content-actions";

export function AdminPostActions({ resourceId }: { resourceId: string }) {
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ message: string; ok: boolean } | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(action: "DELETE" | "FLAG" | "REMOVE") {
    const formData = new FormData();
    formData.set("action", action);
    formData.set("resourceId", resourceId);
    formData.set("note", note);
    startTransition(async () => {
      try {
        setResult(await moderateAdminPost(formData));
      } catch {
        setResult({ message: "The post action failed. Try again.", ok: false });
      }
    });
  }

  return (
    <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4">
      <h2 className="text-[15px] font-semibold text-slate-50">Post actions</h2>
      <p className="mt-1 text-[11.5px] leading-5 text-slate-500">Every action hides the post immediately and notifies its author.</p>
      <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Reason for this action" className="mt-3 min-h-[88px] w-full resize-none rounded-[10px] border border-[#25314d] bg-[#080d1a] px-3 py-2 text-[12px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-indigo-500/40" />
      <div className="mt-2 grid gap-2">
        <button type="button" disabled={pending} onClick={() => submit("FLAG")} className="inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-violet-500/20 bg-violet-500/10 text-[12px] font-semibold text-violet-100 disabled:opacity-50"><Flag size={14} /> Flag for review</button>
        <button type="button" disabled={pending} onClick={() => submit("REMOVE")} className="inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-amber-500/20 bg-amber-500/10 text-[12px] font-semibold text-amber-100 disabled:opacity-50"><UserX size={14} /> Remove post</button>
        <button type="button" disabled={pending} onClick={() => submit("DELETE")} className="inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-rose-500/20 bg-rose-500/10 text-[12px] font-semibold text-rose-100 disabled:opacity-50"><Trash2 size={14} /> Delete post</button>
      </div>
      {result ? <p role="status" className={`mt-2 text-[11.5px] ${result.ok ? "text-emerald-300" : "text-rose-300"}`}>{result.message}</p> : null}
    </section>
  );
}
