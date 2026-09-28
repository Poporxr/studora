"use client";
import { useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import { ArrowLeft, Bookmark, ChevronRight, FileText, FolderOpen, X } from "lucide-react";

type SavedDocument = { id: string; title: string; category: string };

export function StudentSageAttachments({ onClose, onDevice, onSelect }: {
  onClose: () => void;
  onDevice: () => void;
  onSelect: (document: SavedDocument) => void;
}) {
  const [saved, setSaved] = useState(false);
  const [items, setItems] = useState<SavedDocument[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [page, setPage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!saved) return;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ limit: "24" });
        if (page) params.set("cursor", page);
        const response = await fetch(`/api/student/bookmarks?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Couldn't load bookmarks. Please try again.");
        const data = await response.json() as { items: SavedDocument[]; nextCursor: string | null };
        if (controller.signal.aborted) return;
        setItems(current => page ? [...current, ...data.items.filter(item => !current.some(existing => existing.id === item.id))] : data.items);
        setCursor(data.nextCursor);
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Couldn't load bookmarks.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [saved, page, attempt]);
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[85] bg-black/40" />
      <Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-[86] mx-auto flex max-h-[72dvh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-200 bg-white px-3 pb-[max(16px,env(safe-area-inset-bottom))] text-slate-900 outline-none dark:border-white/10 dark:bg-[#111] dark:text-slate-100">
        <div className="mx-auto my-2 h-1 w-9 rounded-full bg-slate-300 dark:bg-white/20" />
        <header className="flex min-h-11 items-center gap-2">
          {saved ? <button type="button" aria-label="Back to attachment options" onClick={() => setSaved(false)} className="flex h-10 w-10 items-center justify-center"><ArrowLeft size={18} /></button> : null}
          <Dialog.Title className="flex-1 text-sm font-bold">{saved ? "Bookmarks" : "Attach a document"}</Dialog.Title>
          <Dialog.Close aria-label="Close attachments" className="flex h-10 w-10 items-center justify-center"><X size={18} /></Dialog.Close>
        </header>
        {saved ? <div className="min-h-0 overflow-y-auto">
          {items.map(item => <button key={item.id} type="button" onClick={() => onSelect(item)} className="flex min-h-16 w-full items-center gap-3 border-b border-slate-100 py-2 text-left dark:border-white/5"><FileText size={20} className="shrink-0 text-slate-400" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.title}</span><span className="text-xs text-slate-500">{item.category}</span></span><ChevronRight size={16} /></button>)}
          {loading ? <p role="status" className="py-5 text-center text-xs text-slate-500">Loading bookmarks...</p> : null}
          {error ? <div role="alert" className="py-3 text-sm text-red-500">{error}<button type="button" onClick={() => setAttempt(value => value + 1)} className="ml-2 min-h-10 underline">Retry</button></div> : null}
          {!loading && !error && !items.length ? <p className="py-6 text-center text-sm text-slate-500">Bookmark a document to attach it here.</p> : null}
          {cursor && !loading && !error ? <button type="button" onClick={() => setPage(cursor)} className="min-h-11 w-full text-sm font-semibold">Load more</button> : null}
        </div> : <div className="pb-2">
          <button type="button" onClick={() => setSaved(true)} className="flex min-h-16 w-full items-center gap-3 text-left"><Bookmark size={21} /><span className="flex-1"><span className="block text-sm font-semibold">From bookmarks</span><span className="text-xs text-slate-500">Choose a saved document</span></span><ChevronRight size={17} /></button>
          <button type="button" onClick={onDevice} className="flex min-h-16 w-full items-center gap-3 text-left"><FolderOpen size={21} /><span className="flex-1"><span className="block text-sm font-semibold">From device</span><span className="text-xs text-slate-500">Upload a PDF, up to 20 MB</span></span><ChevronRight size={17} /></button>
        </div>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
