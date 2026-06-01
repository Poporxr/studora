"use client";

import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Document, Page as PdfPage, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

import type { StudentResourceDetail } from "./student-resource-detail-data";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "react-pdf/node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

function ResourceFileIcon({
  fileType,
}: {
  fileType: string;
}) {
  return (
    <div className="flex h-[84px] w-[68px] shrink-0 flex-col overflow-hidden rounded-[14px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
      <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-2">
        <div className="h-[3px] w-8 rounded-full bg-[var(--student-accent)]/35" />
        <div className="h-[3px] w-7 rounded-full bg-[var(--student-accent)]/25" />
        <div className="h-[3px] w-6 rounded-full bg-[var(--student-accent)]/25" />
      </div>
      <div className="truncate bg-[var(--student-accent)] px-1 py-1 text-center text-[9px] font-bold tracking-[0.08em] text-white">
        {fileType}
      </div>
    </div>
  );
}

export function PdfPreviewCard({ resource }: { resource: StudentResourceDetail }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(720);
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setContainerWidth(Math.max(280, Math.floor(entry.contentRect.width)));
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const pageProgress = pageCount
    ? Math.min(100, Math.max(0, (pageNumber / pageCount) * 100))
    : 0;
  const availableWidth = Math.max(248, containerWidth - 16);
  const previewWidth = Math.max(220, Math.min(availableWidth, 1040) * scale);
  const canPreviewPdf =
    resource.fileUrl && resource.fileType.toLowerCase().includes("pdf");

  return (
    <section className="rounded-[22px] bg-[var(--student-surface)] p-2.5 shadow-[var(--student-shadow)] ring-1 ring-black/5 sm:rounded-[24px] sm:p-3.5 dark:ring-white/8">
      <div className="mb-3 flex items-center justify-between gap-3 px-1 sm:px-1.5">
        <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
          Preview
        </h2>
        <p className="text-[12px] font-medium text-[var(--student-text-muted)]">
          Page {pageNumber} of {pageCount || 1}
        </p>
      </div>

      {canPreviewPdf ? (
        <div className="mb-3 grid grid-cols-2 gap-2 px-1 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:px-1.5">
          <div className="grid min-w-0 grid-cols-[36px_minmax(0,1fr)_36px] items-center gap-1 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-1 sm:inline-grid sm:min-w-[184px]">
            <button
              type="button"
              onClick={() => setPageNumber((current) => Math.max(1, current - 1))}
              disabled={pageNumber <= 1}
              aria-label="Previous PDF page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
            </button>
            <span className="hidden min-w-0 text-center text-[12px] font-semibold text-[var(--student-text-muted)] min-[360px]:block">
              {pageNumber}/{pageCount || 1}
            </span>
            <button
              type="button"
              onClick={() =>
                setPageNumber((current) =>
                  pageCount ? Math.min(pageCount, current + 1) : current,
                )
              }
              disabled={!pageCount || pageNumber >= pageCount}
              aria-label="Next PDF page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>

          <div className="grid min-w-0 grid-cols-[32px_minmax(42px,1fr)_32px_32px] items-center gap-1 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-1 min-[390px]:grid-cols-[36px_minmax(52px,1fr)_36px_36px] sm:inline-grid sm:min-w-[188px]">
            <button
              type="button"
              onClick={() => setScale((current) => Math.max(0.7, current - 0.1))}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface)]"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={2.4} />
            </button>
            <span className="min-w-0 text-center text-[12px] font-semibold text-[var(--student-text-muted)]">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((current) => Math.min(1.6, current + 0.1))}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface)]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={() => setScale(1)}
              aria-label="Reset zoom"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface)] hover:text-[var(--student-text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.4} />
            </button>
          </div>
        </div>
      ) : null}

      <div
        ref={containerRef}
        className="overflow-x-auto overflow-y-hidden rounded-[16px] bg-[var(--student-surface-alt)] p-1.5 ring-1 ring-black/5 sm:rounded-[18px] sm:p-2 dark:ring-white/8"
      >
        {canPreviewPdf ? (
          <Document
            file={resource.fileUrl}
            loading={
              <div className="flex min-h-[300px] items-center justify-center text-[13px] text-[var(--student-text-muted)]">
                Loading PDF preview...
              </div>
            }
            error={
              <div className="flex min-h-[300px] items-center justify-center px-5 text-center text-[13px] text-[var(--student-text-muted)]">
                PDF preview is unavailable for this resource.
              </div>
            }
            onLoadSuccess={({ numPages }) => {
              setPageCount(numPages);
              setPageNumber((current) => Math.min(current, numPages));
            }}
          >
            <div className="mx-auto w-fit max-w-none overflow-hidden rounded-[10px] bg-[var(--student-surface)]">
              <PdfPage
                pageNumber={pageNumber}
                width={previewWidth}
                renderAnnotationLayer
                renderTextLayer
              />
            </div>
          </Document>
        ) : (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 px-5 text-center">
            <ResourceFileIcon fileType={resource.fileType} />
            <p className="max-w-sm text-[13px] leading-6 text-[var(--student-text-muted)]">
              Inline preview is available for PDFs. Use the action buttons to
              open or download this file.
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2 px-1 sm:gap-3 sm:px-1.5">
        <div className="h-1.5 w-full rounded-full bg-[var(--student-surface-alt)]">
          <div
            className="h-full rounded-full bg-[var(--student-accent)] transition-[width]"
            style={{ width: `${pageProgress || 8}%` }}
          />
        </div>
        {resource.fileUrl ? (
          <a
            href={resource.fileUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Expand resource preview"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)]"
          >
            <Expand className="h-4 w-4" strokeWidth={2.2} />
          </a>
        ) : null}
      </div>
    </section>
  );
}
