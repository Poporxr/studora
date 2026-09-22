"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Loader2, Search } from "lucide-react";
import { SettingsScreen, settingsButton } from "../_components/settings-screen";
import { searchAcademicOptions, saveAcademicSelection } from "./actions";
type Options = Awaited<ReturnType<typeof searchAcademicOptions>>;
export function AcademicPicker({ field, current, initial, needsInstitution }: { field: "institution" | "department" | "level"; current: { id: string; name: string } | null; initial: Options; needsInstitution: boolean }) {
  const [query, setQuery] = useState("");
  const [data, setData] = useState(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, startSaving] = useTransition();
  const [attempt, setAttempt] = useState(0);
  const requestId = useRef(0);
  const first = useRef(true);
  const router = useRouter();
  const label = field === "institution" ? "university" : field;
  const plural = field === "institution" ? "universities" : `${field}s`;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      setLoading(true); setError("");
      try { const next = await searchAcademicOptions(field, query); if (id === requestId.current) setData(next); }
      catch { if (id === requestId.current) setError(`Couldn't load ${plural}. Check your connection and try again.`); }
      finally { if (id === requestId.current) setLoading(false); }
    }, 250);
    return () => { clearTimeout(timer); requestId.current = id + 1; };
  }, [query, field, plural, attempt]);
  const choose = (id: string) => {
    if (saving) return;
    startSaving(async () => { setError(""); try { const result = await saveAcademicSelection(field, id); if (result.error) setError(result.error); else { router.push(result.nextPath ?? "/student/settings/university"); router.refresh(); } } catch { setError("Couldn't save. Check your connection and try again."); } });
  };
  return <SettingsScreen title={`Choose ${label}`} back="/student/settings/university">
    <label className="flex min-h-12 items-center gap-3 rounded-full bg-[var(--student-surface-alt)] px-4"><Search size={19} className="shrink-0" /><input aria-label={`Search ${plural}`} placeholder={`Search ${plural}`} value={query} maxLength={100} onChange={event => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent py-3 text-[14px] outline-none" /></label>
    {error && <div role="alert" className="space-y-2 text-sm"><p>{error}</p><button className="min-h-11 font-semibold underline" onClick={() => setAttempt(value => value + 1)}>Retry search</button></div>}
    {saving && <p role="status" className="flex gap-2 text-sm"><Loader2 size={18} className="animate-spin" />Saving...</p>}
    {needsInstitution ? <Link className={settingsButton} href="/student/settings/university/institution">Choose a university first</Link> : <>
      {current && <><h2 className="px-4 text-xs font-semibold uppercase tracking-wide text-[var(--student-text-muted)]">Current</h2><Link href="/student/settings/university" className="flex min-h-[52px] items-center gap-3 border-b border-[var(--student-border)] px-3 py-2.5"><span className="flex-1"><strong className="text-[14px]">{current.name}</strong><span className="mt-1 block text-[13px] text-[var(--student-text-muted)]">Current {label}</span></span><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white"><Check size={14} strokeWidth={3} /></span></Link></>}
      <h2 className="px-4 text-xs font-semibold uppercase tracking-wide text-[var(--student-text-muted)]">{plural}</h2>
      {loading && <p role="status" className="py-4 text-center text-sm">Loading...</p>}
      {!loading && !error && !data.rows.length && <div className="py-8 text-center"><h3 className="font-semibold">No {plural} found</h3><p className="mt-2 text-sm text-[var(--student-text-muted)]">Try a different search term.</p></div>}
      <div className="divide-y divide-[var(--student-border)]">{data.rows.map(item => <button key={item.id} disabled={saving || loading} onClick={() => choose(item.id)} className="flex min-h-[52px] w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-[var(--student-surface-alt)] disabled:opacity-50"><span className="min-w-0 flex-1"><strong className="text-[14px]">{item.name}</strong>{field !== "institution" && item.subtitle && <span className="mt-1 block text-[13px] text-[var(--student-text-muted)]">{item.subtitle}</span>}</span>{current?.id === item.id && <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white"><Check size={14} strokeWidth={3} /></span>}</button>)}</div>
      {data.hasMore && <button disabled={loading || saving} className={settingsButton} onClick={async () => { const id = ++requestId.current; setLoading(true); setError(""); try { const next = await searchAcademicOptions(field, query, data.rows.length); if (id === requestId.current) setData(previous => ({ rows: [...previous.rows, ...next.rows], hasMore: next.hasMore })); } catch { if (id === requestId.current) setError("Couldn't load more. Please try again."); } finally { if (id === requestId.current) setLoading(false); } }}>Load more</button>}
    </>}
  </SettingsScreen>;
}
