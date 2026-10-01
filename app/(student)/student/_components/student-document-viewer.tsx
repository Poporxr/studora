"use client";

import { Dialog } from "radix-ui";
import { ChevronLeft, ChevronRight, Download, Minus, Plus, Share2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { clientRateLimitedFetch } from "@/lib/client-rate-limit";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("react-pdf/node_modules/pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

type ViewerFile = { id: string; title: string; fileUrl: string; mimeType: string };

export function StudentDocumentViewer({ resourceId, onClose }: { resourceId: string; onClose: () => void }) {
  const [file, setFile] = useState<ViewerFile | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(320);
  const [copied, setCopied] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/student/resource-viewer?resourceId=${encodeURIComponent(resourceId)}`, { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Couldn't open this document.");
        if (!controller.signal.aborted) setFile(data);
      }).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    void clientRateLimitedFetch("/api/student/resource-view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resourceId }), signal: controller.signal }, { key: `resource-view:${resourceId}`, dedupe: true, minIntervalMs: 5000 }).catch(() => {});
    return () => controller.abort();
  }, [resourceId, attempt]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width - 16)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  async function share() {
    const url = `${location.origin}/student/home?document=${encodeURIComponent(resourceId)}`;
    try {
      if (navigator.share) await navigator.share({ title: file?.title, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setError("Couldn't share. Please try again.");
    }
  }

  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/60" />
      <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[111] flex h-dvh flex-col bg-[var(--student-app-bg)] text-[var(--student-text)] outline-none">
        <header className="flex shrink-0 items-center gap-2 border-b border-[var(--student-border)] bg-[var(--student-surface)] px-2 pb-1 pt-[max(4px,env(safe-area-inset-top))]">
          <Dialog.Close aria-label="Close document" className="flex h-10 w-10 shrink-0 items-center justify-center"><X size={21} /></Dialog.Close>
          <Dialog.Title className="min-w-0 flex-1 truncate text-center text-sm font-semibold">{file?.title || "Document"}</Dialog.Title>
          <button type="button" onClick={share} aria-label={copied ? "Link copied" : "Share document"} className="flex h-10 w-10 items-center justify-center"><Share2 size={18} /></button>
          {file && <a href={`${file.fileUrl}&download=1`} aria-label="Download document" className="flex h-10 w-10 items-center justify-center"><Download size={18} /></a>}
        </header>
        <div ref={container} className="min-h-0 flex-1 overflow-auto p-2">
          {error ? <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 text-sm"><p>{error}</p><button onClick={() => { setError(""); setFile(null); setAttempt(n => n + 1); }} className="p-2 font-semibold underline">Try again</button></div> : !file ? <p role="status" className="p-6 text-center text-sm">Opening document…</p> : file.mimeType === "application/pdf" ? <Document key={attempt} file={file.fileUrl} onLoadSuccess={({ numPages }) => setPages(numPages)} onLoadError={() => setError("Couldn't load this PDF. Please try again.")} loading={<p role="status" className="p-6 text-center text-sm">Loading PDF…</p>} className="mx-auto w-fit">
            <Page pageNumber={page} width={Math.min(width, 1000) * zoom} devicePixelRatio={Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, 2)} loading={<p role="status" className="p-6 text-center text-sm">Loading page…</p>} onRenderError={() => setError("Couldn't display this page.")} />
          </Document> : <div className="flex h-full flex-col items-center justify-center gap-3 text-sm"><p>This file can be opened on your device.</p><a href={`${file.fileUrl}&download=1`} className="p-3 font-semibold underline">Download file</a></div>}
        </div>
        {file?.mimeType === "application/pdf" && !error && <footer className="flex shrink-0 items-center justify-center gap-1 border-t border-[var(--student-border)] bg-[var(--student-surface)] px-2 pb-[max(4px,env(safe-area-inset-bottom))] pt-1 text-xs">
          <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(n => n - 1)} className="flex h-10 w-10 items-center justify-center disabled:opacity-30"><ChevronLeft size={18} /></button>
          <span aria-live="polite" className="min-w-16 text-center">{pages ? `${page} / ${pages}` : "Loading…"}</span>
          <button aria-label="Next page" disabled={!pages || page >= pages} onClick={() => setPage(n => n + 1)} className="flex h-10 w-10 items-center justify-center disabled:opacity-30"><ChevronRight size={18} /></button>
          <button aria-label="Zoom out" disabled={zoom <= 0.6} onClick={() => setZoom(n => Math.max(0.6, n - 0.2))} className="ml-3 flex h-10 w-10 items-center justify-center disabled:opacity-30"><Minus size={16} /></button>
          <span className="w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom(n => Math.min(2, n + 0.2))} className="flex h-10 w-10 items-center justify-center disabled:opacity-30"><Plus size={16} /></button>
        </footer>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
