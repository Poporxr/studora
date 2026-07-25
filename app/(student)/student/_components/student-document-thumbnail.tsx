"use client";

import { FileText } from "lucide-react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { memo } from "react";

const FeedPdfThumbnail = dynamic(
  () => import("./student-feed-pdf-thumbnail").then((mod) => mod.FeedPdfThumbnail),
  { ssr: false, loading: () => <div className="h-full w-full bg-[#f2ede5] dark:bg-[#202020]" /> }
);

type StudentDocumentThumbnailProps = {
  fileUrl?: string | null;
  thumbnailUrl?: string | null;
  fileType?: string;
  title?: string;
  description?: string;
  fileSize?: string;
  pages?: string;
  variant?: "feed" | "course";
  previewHeight?: number;
};

export const StudentDocumentThumbnail = memo(function StudentDocumentThumbnail({
  fileUrl,
  thumbnailUrl,
  fileType = "PDF",
  title,
  fileSize,
  pages,
  variant = "feed",
  previewHeight,
}: StudentDocumentThumbnailProps) {
  const isPdf = fileType.toLowerCase().includes("pdf") || fileUrl?.toLowerCase().endsWith(".pdf");
  const hasThumbnail = Boolean(thumbnailUrl);
  
  // Decide heights based on mobile design logic
  const isCompact = variant === "feed";
  const defaultHeight = isCompact 
    ? (hasThumbnail ? 116 : 86)
    : (hasThumbnail ? 140 : 110);
  
  const height = previewHeight ?? defaultHeight;

  const normalizedType = (fileType.trim() || "PDF").toUpperCase();

  const previewContent = (
    <div 
      className="relative flex w-full shrink-0 flex-col items-center justify-center overflow-hidden bg-[#F2EDE5] dark:bg-[#1a1a1a]"
      style={{ height }}
    >
      {hasThumbnail ? (
        <Image
          src={thumbnailUrl!}
          alt={title || "Document thumbnail"}
          fill
          className="object-cover"
          unoptimized
        />
      ) : isPdf && fileUrl ? (
        <div className="relative h-full w-full overflow-hidden flex items-center justify-center bg-[#F2EDE5] dark:bg-[#1a1a1a]">
          <FeedPdfThumbnail fileUrl={fileUrl} />
          {/* Fallback Badge like mobile */}
          <span className="absolute bottom-2 right-2 z-10 flex items-center gap-1 rounded-[4px] bg-red-500/90 px-1.5 py-0.5 text-[9px] font-black tracking-wide text-white shadow-sm">
            <FileText className="h-2.5 w-2.5" strokeWidth={2.6} />
            PDF
          </span>
        </div>
      ) : (
        /* Mobile skeleton fallback exact match */
        <div className="relative h-full w-full bg-white dark:bg-[#111]">
          {/* Top header */}
          <div className="flex h-[40px] w-full border-b border-slate-200/80 dark:border-white/[0.08]">
            <div className="h-full w-[16px] bg-red-500" />
            <div className="flex flex-1 flex-col justify-center px-4 gap-2.5">
               <div className="h-1.5 w-4/5 bg-slate-800 dark:bg-slate-300" />
               <div className="h-[3px] w-2/3 bg-slate-200 dark:bg-white/[0.1]" />
            </div>
          </div>
          {/* Skeleton rows */}
          <div className="flex flex-col gap-2.5 px-4 py-3">
            {[92, 83, 74, 65, 56].map((width, i) => (
              <div key={i} className="h-1 bg-slate-200 dark:bg-white/[0.08]" style={{ width: `${width}%` }} />
            ))}
          </div>
          {/* Bottom badge */}
          <span className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-1 rounded-[4px] bg-red-500 px-1.5 py-0.5 text-[9px] font-black tracking-wide text-white shadow-sm">
            <FileText className="h-2.5 w-2.5" strokeWidth={2.6} />
            {normalizedType}
          </span>
        </div>
      )}
    </div>
  );

  if (variant === "course") {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-colors dark:border-white/[0.06] dark:bg-white/[0.02]">
        {previewContent}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[14px] border border-slate-200/80 bg-white transition-colors hover:border-slate-300 dark:border-white/[0.06] dark:bg-[#111] dark:hover:border-white/[0.12]">
      {previewContent}
      <div className="flex flex-col border-t border-slate-200/80 bg-white dark:border-white/[0.06] dark:bg-[#111] px-3.5 py-2.5">
        <p className="truncate text-[13px] font-bold text-slate-800 dark:text-slate-200">
          {title || "Attached document"}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
          <span>{fileSize || "Unknown size"}</span>
          {fileSize && pages ? <span className="h-[3px] w-[3px] rounded-full bg-slate-300 dark:bg-slate-600" /> : null}
          <span>{pages || "0 pages"}</span>
        </div>
      </div>
    </div>
  );
});
