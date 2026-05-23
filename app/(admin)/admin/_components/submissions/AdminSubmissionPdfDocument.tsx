"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "react-pdf/node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

type AdminSubmissionPdfDocumentProps = {
  downloadUrl: string;
  fileUrl: string;
  fileName: string;
};

export function AdminSubmissionPdfDocument({
  downloadUrl,
  fileUrl,
  fileName,
}: AdminSubmissionPdfDocumentProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);
  const [containerWidth, setContainerWidth] = useState(720);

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

  const availableWidth = Math.max(244, containerWidth - 24);
  const previewWidth = Math.max(220, Math.min(availableWidth, 760) * scale);
  const visiblePageButtons = Array.from(
    { length: Math.min(pageCount || 1, 6) },
    (_, index) => index + 1,
  );
  const pageProgress = pageCount
    ? Math.min(100, Math.max(0, (pageNumber / pageCount) * 100))
    : 0;

  return (
    <div className="overflow-hidden rounded-[12px] border border-[#25314d] bg-[#111827]">
      <div className="flex flex-col gap-2 border-b border-[#25314d] bg-[#182033] px-2.5 py-2.5 text-slate-300 sm:flex-row sm:items-center sm:justify-between sm:px-3">
        <div className="grid grid-cols-[32px_minmax(66px,1fr)_32px_auto_auto_auto_auto] items-center gap-1 text-[11px] sm:flex sm:gap-2">
          <button
            type="button"
            onClick={() => setPageNumber((current) => Math.max(current - 1, 1))}
            disabled={pageNumber <= 1}
            aria-label="Previous PDF page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0b1120] text-slate-100 transition hover:text-indigo-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="rounded bg-[#0b1120] px-2 py-1 text-center font-mono text-slate-100">
            {pageNumber}/{pageCount || "-"}
          </span>
          <button
            type="button"
            onClick={() =>
              setPageNumber((current) =>
                pageCount ? Math.min(current + 1, pageCount) : current,
              )
            }
            disabled={!pageCount || pageNumber >= pageCount}
            aria-label="Next PDF page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0b1120] text-slate-100 transition hover:text-indigo-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="mx-1 hidden h-4 w-px bg-[#33415f] sm:block" />
          <button
            type="button"
            onClick={() => setScale((current) => Math.max(current - 0.1, 0.7))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition hover:bg-[#0b1120] hover:text-indigo-300"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="rounded bg-[#0b1120] px-2 py-1 text-center font-mono text-slate-100">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((current) => Math.min(current + 0.1, 1.5))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition hover:bg-[#0b1120] hover:text-indigo-300"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition hover:bg-[#0b1120] hover:text-indigo-300"
            aria-label="Reset zoom"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2">
          <a
            href={downloadUrl}
            download={fileName}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition hover:bg-[#0b1120] hover:text-indigo-300"
            aria-label="Download PDF"
          >
            <Download className="h-4 w-4" />
          </a>
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition hover:bg-[#0b1120] hover:text-indigo-300"
            aria-label="Open PDF in new tab"
          >
            <Maximize2 className="h-4 w-4" />
          </a>
        </div>
      </div>

      <div className="grid min-h-[360px] grid-cols-1 bg-[#151c2a] lg:grid-cols-[112px_1fr]">
        <div className="border-b border-[#25314d] bg-[#101722] px-3 py-2 lg:border-b-0 lg:border-r lg:px-4 lg:py-4">
          <div className="flex gap-2 overflow-x-auto lg:block lg:overflow-visible">
            {visiblePageButtons.map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setPageNumber(page)}
                className="block shrink-0 text-center lg:mb-4 lg:w-full"
              >
                <div
                  className={`mx-auto flex h-16 w-11 items-center justify-center rounded-[4px] border bg-slate-100 text-[10px] font-semibold text-slate-500 lg:h-20 lg:w-14 ${
                    page === pageNumber
                      ? "border-indigo-400 ring-2 ring-indigo-500/60"
                      : "border-slate-300"
                  }`}
                >
                  {page}
                </div>
                <p className="mt-1 text-[10px] text-slate-400">{page}</p>
              </button>
            ))}
            {pageCount > visiblePageButtons.length ? (
              <span className="flex h-16 shrink-0 items-center px-1 text-[11px] font-semibold text-slate-500 lg:h-auto lg:justify-center lg:py-1">
                +{pageCount - visiblePageButtons.length}
              </span>
            ) : null}
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-[#0b1120]">
            <div
              className="h-full rounded-full bg-indigo-400 transition-[width]"
              style={{ width: `${pageProgress || 8}%` }}
            />
          </div>
        </div>

        <div ref={containerRef} className="min-w-0 overflow-auto px-2 py-4 sm:px-4 sm:py-5">
          <Document
            file={fileUrl}
            loading={
              <div className="flex min-h-[320px] items-center justify-center text-[13px] text-slate-400">
                Loading PDF preview...
              </div>
            }
            error={
              <div className="flex min-h-[320px] items-center justify-center rounded-[10px] border border-rose-500/25 bg-rose-500/10 px-4 text-center text-[13px] text-rose-200">
                Unable to load this PDF preview.
              </div>
            }
            onLoadSuccess={({ numPages }) => {
              setPageCount(numPages);
              setPageNumber((current) => Math.min(current, numPages));
            }}
          >
            <div className="mx-auto w-fit overflow-hidden rounded-[4px] bg-white shadow-[0_18px_42px_rgba(0,0,0,0.35)]">
              <Page
                pageNumber={pageNumber}
                width={previewWidth}
                renderAnnotationLayer
                renderTextLayer
              />
            </div>
          </Document>
        </div>
      </div>
    </div>
  );
}


