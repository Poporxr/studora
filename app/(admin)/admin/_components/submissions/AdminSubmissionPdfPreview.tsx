"use client";

import dynamic from "next/dynamic";

type AdminSubmissionPdfPreviewProps = {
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
  fileUrl,
  fileName,
}: AdminSubmissionPdfPreviewProps) {
  return <AdminSubmissionPdfDocument fileUrl={fileUrl} fileName={fileName} />;
}
