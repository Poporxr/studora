"use client";

import { useRef } from "react";
import { CheckCircle2, FileText, Upload, X } from "lucide-react";
import { StepBadge } from "./student-pdf-chat-shared-ui";

export function PdfUploadSection({
  pdfFile,
  isDragging,
  onDragChange,
  onFileSelect,
  onFileClear,
}: {
  pdfFile: File | null;
  isDragging: boolean;
  onDragChange: (value: boolean) => void;
  onFileSelect: (file: File) => void;
  onFileClear: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <StepBadge n={1} />
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Upload your PDF
          </h2>
        </div>
        <span className="text-[12px] text-slate-400">PDF only</span>
      </div>

      {!pdfFile ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            onDragChange(true);
          }}
          onDragLeave={() => onDragChange(false)}
          onDrop={(event) => {
            event.preventDefault();
            onDragChange(false);
            const nextFile = event.dataTransfer.files[0];
            if (nextFile) onFileSelect(nextFile);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-[1.5px] border-dashed px-6 py-10 text-center transition-colors ${
            isDragging
              ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
              : "border-[#e2e8f0] bg-slate-50 hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)]/40"
          }`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
            <Upload className="h-7 w-7 text-[var(--student-accent)]" strokeWidth={1.8} />
          </div>
          <p className="mb-1 text-[15px] font-semibold text-slate-900">
            Drag and drop your PDF here
          </p>
          <p className="mb-5 text-[13px] text-slate-400">PDF only, max 50MB</p>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--student-accent)] px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_8px_18px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
          >
            <Upload className="h-4 w-4" strokeWidth={2} />
            Choose File
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
            <FileText className="h-5 w-5 text-[var(--student-accent)]" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-slate-900">
              {pdfFile.name}
            </p>
            <p className="text-[12px] text-slate-400">
              {(pdfFile.size / 1024 / 1024).toFixed(1)} MB
            </p>
          </div>
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" strokeWidth={2} />
          <button
            type="button"
            onClick={onFileClear}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-400 transition-colors hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.5} />
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.[0]) onFileSelect(event.target.files[0]);
        }}
      />
    </div>
  );
}
