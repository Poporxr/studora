"use client";

import dynamic from "next/dynamic";
import { Download, ExternalLink, FileText } from "lucide-react";

type AdminSubmissionPdfPreviewProps = {
  downloadUrl: string;
  fileUrl: string;
  fileName: string;
};

const AdminSubmissionPdfDocument = dynamic(
  () =>
    import("./AdminSubmissionPdfDocument").then(
      (mod) => mod.AdminSubmissionPdfDocument,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[360px] items-center justify-center rounded-[12px] border border-[#25314d] bg-[#111827] text-[13px] text-slate-400">
        Loading PDF preview...
      </div>
    ),
  },
);

export function AdminSubmissionPdfPreview({
  downloadUrl,
  fileUrl,
  fileName,
}: AdminSubmissionPdfPreviewProps) {
  const isPdf = fileName.toLowerCase().endsWith(".pdf");

  if (!fileUrl) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[12px] border border-[#25314d] bg-[#111827] px-4 text-center">
        <FileText className="mb-3 h-9 w-9 text-slate-500" />
        <p className="text-[13px] font-semibold text-slate-200">No file available</p>
        <p className="mt-1 max-w-[320px] text-[12px] leading-5 text-slate-500">
          This submission does not have a stored file to preview or download.
        </p>
      </div>
    );
  }

  if (!isPdf) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[12px] border border-[#25314d] bg-[#111827] px-4 text-center">
        <FileText className="mb-3 h-9 w-9 text-slate-500" />
        <p className="text-[13px] font-semibold text-slate-200">
          Preview is available for PDF files
        </p>
        <p className="mt-1 max-w-[360px] text-[12px] leading-5 text-slate-500">
          Download or open this file directly to review it.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <a
            href={downloadUrl}
            download={fileName}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-[#25314d] bg-[#0d1326] px-3 text-[12px] font-semibold text-slate-300 transition hover:border-indigo-500/25 hover:text-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </a>
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-[#25314d] bg-[#0d1326] px-3 text-[12px] font-semibold text-slate-300 transition hover:border-indigo-500/25 hover:text-slate-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open
          </a>
        </div>
      </div>
    );
  }

  return (
    <AdminSubmissionPdfDocument
      downloadUrl={downloadUrl}
      fileUrl={fileUrl}
      fileName={fileName}
    />
  );
}
