"use client";

import { useRef, useState } from "react";
import { FileUp, UploadCloud, X } from "lucide-react";

type AdminUploadModalProps = {
  open: boolean;
  title: string;
  description: string;
  accept?: string;
  multiple?: boolean;
  onClose: () => void;
  onUpload?: (files: File[]) => void;
};

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(size / 1024, 1).toFixed(0)} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

export function AdminUploadModal({
  open,
  title,
  description,
  accept,
  multiple = true,
  onClose,
  onUpload,
}: AdminUploadModalProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const nextFiles = Array.from(fileList);
    setFiles((current) => (multiple ? [...current, ...nextFiles] : nextFiles.slice(0, 1)));
  }

  function closeModal() {
    setFiles([]);
    setIsDragging(false);
    onClose();
  }

  function uploadFiles() {
    if (files.length === 0) return;
    onUpload?.(files);
    closeModal();
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/72 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-upload-title"
    >
      <button
        type="button"
        aria-label="Close upload modal"
        className="absolute inset-0 cursor-default"
        onClick={closeModal}
      />

      <div className="relative w-full max-w-[520px] overflow-hidden rounded-[18px] border border-[#25314d] bg-[linear-gradient(180deg,#10172b_0%,#080d1d_100%)] p-5 shadow-[0_28px_80px_rgba(0,0,0,0.45)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[13px] border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
              <UploadCloud className="h-5 w-5" strokeWidth={2.1} />
            </div>
            <h2
              id="admin-upload-title"
              className="text-[18px] font-semibold tracking-[-0.03em] text-slate-50"
            >
              {title}
            </h2>
            <p className="mt-2 text-[13px] leading-6 text-slate-400">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-violet-500/25 hover:text-slate-100"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            addFiles(event.dataTransfer.files);
          }}
          className={`mt-5 cursor-pointer rounded-[16px] border border-dashed p-6 text-center transition ${
            isDragging
              ? "border-indigo-400 bg-indigo-500/10"
              : "border-[#33415f] bg-[#0b1120] hover:border-indigo-500/35 hover:bg-[#10172a]"
          }`}
          onClick={() => inputRef.current?.click()}
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] border border-[#25314d] bg-[#10172a] text-indigo-300">
            <FileUp className="h-5 w-5" strokeWidth={2.1} />
          </div>
          <p className="text-[14px] font-semibold text-slate-100">
            Drop files here or click to browse
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            File upload only for now.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept={accept}
            multiple={multiple}
            className="hidden"
            onChange={(event) => addFiles(event.target.files)}
          />
        </div>

        {files.length > 0 ? (
          <div className="mt-4 max-h-[168px] space-y-2 overflow-y-auto pr-1">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${file.size}-${index}`}
                className="flex items-center gap-3 rounded-[12px] border border-[#1a2640] bg-[#0b1120] px-3 py-2.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-indigo-500/10 text-indigo-300">
                  <FileUp className="h-4 w-4" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-slate-100">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatFileSize(file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))
                  }
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2.3} />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={closeModal}
            className="inline-flex h-10 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-semibold text-slate-200 transition hover:border-violet-500/25 hover:bg-[#10172a]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={uploadFiles}
            disabled={files.length === 0}
            className="inline-flex h-10 items-center justify-center rounded-[11px] border border-indigo-500/20 bg-indigo-600 px-4 text-[13px] font-semibold text-white shadow-[0_14px_28px_rgba(79,70,229,0.2)] transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Upload {files.length > 0 ? `(${files.length})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
