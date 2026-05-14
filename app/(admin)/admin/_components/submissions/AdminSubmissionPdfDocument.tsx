"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { Download, Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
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

  const previewWidth = Math.min(containerWidth - 48, 720) * scale;

  return (
    <div className="overflow-hidden rounded-[12px] border border-[#25314d] bg-[#111827]">
      <div className="flex h-10 items-center justify-between border-b border-[#25314d] bg-[#182033] px-3 text-slate-300">
        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setPageNumber((current) => Math.max(current - 1, 1))}
            className="rounded bg-[#0b1120] px-2 py-0.5 font-mono text-slate-100 transition hover:text-indigo-300"
            aria-label="Previous PDF page"
          >
            {pageNumber}
          </button>
          <span className="text-slate-500">/ {pageCount || "-"}</span>
          <span className="mx-2 h-4 w-px bg-[#33415f]" />
          <button
            type="button"
            onClick={() => setScale((current) => Math.max(current - 0.1, 0.7))}
            className="transition hover:text-indigo-300"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="rounded bg-[#0b1120] px-2 py-0.5 font-mono text-slate-100">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((current) => Math.min(current + 0.1, 1.5))}
            className="transition hover:text-indigo-300"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1)}
            className="transition hover:text-indigo-300"
            aria-label="Reset zoom"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={downloadUrl}
            download={fileName}
            className="transition hover:text-indigo-300"
            aria-label="Download PDF"
          >
            <Download className="h-4 w-4" />
          </a>
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-indigo-300"
            aria-label="Open PDF in new tab"
          >
            <Maximize2 className="h-4 w-4" />
          </a>
        </div>
      </div>

      <div className="grid min-h-[360px] grid-cols-1 bg-[#151c2a] lg:grid-cols-[112px_1fr]">
        <div className="hidden border-r border-[#25314d] bg-[#101722] px-4 py-4 lg:block">
          {Array.from({ length: Math.min(pageCount || 1, 4) }, (_, index) => {
            const page = index + 1;

            return (
              <button
                key={page}
                type="button"
                onClick={() => setPageNumber(page)}
                className="mb-4 block w-full text-center"
              >
                <div
                  className={`mx-auto flex h-20 w-14 items-center justify-center rounded-[4px] border bg-slate-100 text-[10px] font-semibold text-slate-500 ${
                    page === pageNumber
                      ? "border-indigo-400 ring-2 ring-indigo-500/60"
                      : "border-slate-300"
                  }`}
                >
                  {page}
                </div>
                <p className="mt-1 text-[10px] text-slate-400">{page}</p>
              </button>
            );
          })}
        </div>

        <div ref={containerRef} className="min-w-0 overflow-auto px-4 py-5">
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


