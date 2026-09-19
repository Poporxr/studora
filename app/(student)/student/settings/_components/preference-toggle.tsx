"use client";
import { useState, useTransition } from "react";
import { savePreference } from "../preferences/actions";
export function PreferenceToggle({ preference, initial, label, description }: { preference: string; initial: boolean; label: string; description: string }) {
  const [checked, setChecked] = useState(initial);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return <div className="px-5 py-4"><div className="flex items-center gap-4"><div className="min-w-0 flex-1"><h2 className="text-base font-bold">{label}</h2><p className="mt-1 text-[13px] leading-[18px] text-[var(--student-text-muted)]">{description}</p></div><button type="button" role="switch" aria-label={label} aria-checked={checked} disabled={pending} onClick={() => { const next = !checked; startTransition(async () => { setError(""); try { const result = await savePreference(preference, next); if (result.error) setError(result.error); else setChecked(next); } catch { setError("Couldn't save. Check your connection and try again."); } }); }} className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition disabled:opacity-50 ${checked ? "bg-[var(--student-accent)]" : "bg-[var(--student-border)]"}`}><span className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} /></button></div>{error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}</div>;
}
