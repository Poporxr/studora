"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  FileText,
  Folder,
  GraduationCap,
  MessageSquareText,
  Upload,
  UploadCloud,
  X,
} from "lucide-react";

type AdminUploadModalProps = {
  open: boolean;
  title: string;
  description: string;
  accept?: string;
  multiple?: boolean;
  onClose: () => void;
  onUpload?: (formData: FormData) => Promise<void> | void;
};

type UploadStep = 1 | 2 | 3;

const steps = [
  { id: 1, label: "Upload File" },
  { id: 2, label: "Resource Details" },
  { id: 3, label: "Review & Upload" },
] as const;

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(size / 1024, 1).toFixed(0)} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function fileExtension(fileName: string) {
  return fileName.split(".").pop()?.toUpperCase() || "FILE";
}

function StepIndicator({ currentStep }: { currentStep: UploadStep }) {
  return (
    <div className="mx-auto mt-4 grid max-w-[560px] grid-cols-[1fr_1fr_1fr] items-start gap-2">
      {steps.map((step, index) => {
        const complete = currentStep > step.id;
        const active = currentStep === step.id;

        return (
          <div key={step.id} className="relative flex flex-col items-center gap-2">
            {index > 0 ? (
              <div
                className={`absolute right-1/2 top-4 h-px w-full -translate-x-4 ${
                  currentStep > step.id - 1 ? "bg-violet-500" : "bg-[#33415f]"
                }`}
              />
            ) : null}
            <div
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold transition ${
                complete || active
                  ? "border-violet-500/30 bg-gradient-to-br from-violet-500 to-indigo-700 text-white shadow-[0_12px_24px_rgba(124,58,237,0.24)]"
                  : "border-[#33415f] bg-[#0b1120] text-slate-400"
              }`}
            >
              {complete ? <Check className="h-4 w-4" strokeWidth={2.4} /> : step.id}
            </div>
            <p
              className={`text-center text-[10.5px] font-medium ${
                active ? "text-slate-100" : "text-slate-500"
              }`}
            >
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function FieldLabel({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="mb-1.5 block text-[11.5px] font-medium text-slate-300">
      {children}
      {required ? <span className="ml-1 text-rose-400">*</span> : null}
    </label>
  );
}

function ReviewRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof FileText;
  label: string;
  value: string;
}) {
  return (
    <div className="grid gap-2 border-b border-[#1a2238] px-3 py-2.5 last:border-b-0 sm:grid-cols-[210px_1fr] sm:items-start">
      <div className="flex items-center gap-2.5 text-slate-500">
        <Icon className="h-3.5 w-3.5 text-violet-300" strokeWidth={2} />
        <span className="text-[12px]">{label}</span>
      </div>
      <p className="text-[12px] leading-5 text-slate-100">{value || "Not provided"}</p>
    </div>
  );
}

export function AdminUploadModal({
  open,
  title,
  description,
  accept,
  onClose,
  onUpload,
}: AdminUploadModalProps) {
  const [step, setStep] = useState<UploadStep>(1);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [resourceTitle, setResourceTitle] = useState("Data Structures Notes");
  const [course, setCourse] = useState("CSC 203");
  const [category, setCategory] = useState("Lecture Notes");
  const [semester, setSemester] = useState("2nd Semester");
  const [level, setLevel] = useState("Undergraduate");
  const [resourceDescription, setResourceDescription] = useState(
    "Comprehensive notes covering arrays, linked lists, stacks, queues, trees, graphs, and hash tables. Includes key concepts, examples, and practice problems with solutions.",
  );
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const canContinueFromDetails =
    resourceTitle.trim() && course.trim() && category.trim();

  function addFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    setFile(fileList[0] ?? null);
  }

  function closeModal() {
    if (isUploading) return;
    setStep(1);
    setFile(null);
    setIsDragging(false);
    setUploadError(null);
    onClose();
  }

  async function uploadFiles() {
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.set("category", category);
      formData.set("course", course);
      formData.set("description", resourceDescription);
      formData.set("file", file);
      formData.set("level", level);
      formData.set("semester", semester);
      formData.set("title", resourceTitle);

      await onUpload?.(formData);
      setStep(1);
      setFile(null);
      setIsDragging(false);
      setUploadError(null);
      onClose();
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Could not upload this resource.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/82 px-4 py-4 backdrop-blur-sm"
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

      <div className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[740px] flex-col overflow-hidden rounded-[16px] border border-violet-500/45 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.16),transparent_24%),linear-gradient(180deg,#10172b_0%,#080d1d_100%)] shadow-[0_24px_70px_rgba(0,0,0,0.52)]">
        <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-3 pt-4 sm:px-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-violet-500/35 bg-violet-500/10 text-violet-300">
                <UploadCloud className="h-5 w-5" strokeWidth={2} />
              </div>
              <div>
                <h2
                  id="admin-upload-title"
                  className="text-[19px] font-semibold tracking-[-0.04em] text-slate-50"
                >
                  {title}
                </h2>
                <p className="mt-0.5 text-[12px] leading-5 text-slate-400">
                  {description}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-slate-400 transition hover:bg-white/[0.04] hover:text-slate-100"
              aria-label="Close"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>

          <StepIndicator currentStep={step} />

          {step === 1 ? (
            <div className="mt-4 space-y-2.5">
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
                className={`cursor-pointer rounded-[14px] border border-dashed px-5 py-6 text-center transition ${
                  isDragging
                    ? "border-violet-400 bg-violet-500/12"
                    : "border-violet-500/70 bg-[#0b1120]/55 hover:border-violet-400 hover:bg-[#10172a]"
                }`}
                onClick={() => inputRef.current?.click()}
              >
                <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full text-violet-300 shadow-[0_0_24px_rgba(124,58,237,0.28)]">
                  <UploadCloud className="h-8 w-8" strokeWidth={1.7} />
                </div>
                <p className="text-[15px] font-semibold tracking-[-0.03em] text-slate-50">
                  Drag & drop your file here
                </p>
                <p className="mt-0.5 text-[13px] font-semibold text-violet-300">
                  or click to browse
                </p>
                <p className="mt-3 text-[11.5px] text-slate-400">
                  Supported formats:
                </p>
                <p className="mt-0.5 text-[11.5px] text-slate-500">
                  PDF, DOCX, PPTX, TXT, ZIP (Max. 20MB)
                </p>

                <input
                  ref={inputRef}
                  type="file"
                  accept={accept}
                  className="hidden"
                  onChange={(event) => addFiles(event.target.files)}
                />
              </div>

              {file ? (
                <div className="flex items-center gap-3 rounded-[12px] border border-[#25314d] bg-[#0b1120]/82 px-3 py-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-gradient-to-br from-rose-500 to-red-700 text-[11px] font-bold text-white">
                    {fileExtension(file.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-slate-50">
                      {file.name}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-500">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#33415f] text-slate-400 transition hover:border-rose-500/25 hover:bg-rose-500/10 hover:text-rose-300"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="h-5 w-5" strokeWidth={2.3} />
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 2 ? (
            <div className="mt-4 grid gap-3">
              <div>
                <FieldLabel required>Resource Title</FieldLabel>
                <input
                  value={resourceTitle}
                  onChange={(event) => setResourceTitle(event.target.value)}
                  className="h-9 w-full rounded-[9px] border border-[#33415f] bg-[#0b1120]/70 px-3 text-[13px] text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-violet-500/50"
                  placeholder="Data Structures Notes"
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <FieldLabel required>Course / Subject</FieldLabel>
                  <input
                    value={course}
                    onChange={(event) => setCourse(event.target.value)}
                    className="h-9 w-full rounded-[9px] border border-[#33415f] bg-[#0b1120]/70 px-3 text-[13px] text-slate-100 outline-none transition focus:border-violet-500/50"
                  />
                </div>
                <div>
                  <FieldLabel required>Category</FieldLabel>
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="h-9 w-full rounded-[9px] border border-[#33415f] bg-[#0b1120]/70 px-3 text-[13px] text-slate-100 outline-none transition focus:border-violet-500/50"
                  >
                    <option>Lecture Notes</option>
                    <option>Slides</option>
                    <option>Past Questions</option>
                    <option>Assignments</option>
                    <option>Study Guide</option>
                  </select>
                </div>
                <div>
                  <FieldLabel>Semester (Optional)</FieldLabel>
                  <select
                    value={semester}
                    onChange={(event) => setSemester(event.target.value)}
                    className="h-9 w-full rounded-[9px] border border-[#33415f] bg-[#0b1120]/70 px-3 text-[13px] text-slate-100 outline-none transition focus:border-violet-500/50"
                  >
                    <option>1st Semester</option>
                    <option>2nd Semester</option>
                    <option>Full Session</option>
                  </select>
                </div>
                <div>
                  <FieldLabel>Level (Optional)</FieldLabel>
                  <select
                    value={level}
                    onChange={(event) => setLevel(event.target.value)}
                    className="h-9 w-full rounded-[9px] border border-[#33415f] bg-[#0b1120]/70 px-3 text-[13px] text-slate-100 outline-none transition focus:border-violet-500/50"
                  >
                    <option>Undergraduate</option>
                    <option>100 Level</option>
                    <option>200 Level</option>
                    <option>300 Level</option>
                    <option>400 Level</option>
                  </select>
                </div>
              </div>

              <div>
                <FieldLabel>Description (Optional)</FieldLabel>
                <textarea
                  value={resourceDescription}
                  onChange={(event) => setResourceDescription(event.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-[9px] border border-[#33415f] bg-[#0b1120]/70 px-3 py-2 text-[13px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-violet-500/50"
                />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="mt-4 space-y-3">
              {uploadError ? (
                <div className="rounded-[10px] border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-[12px] leading-5 text-rose-200">
                  {uploadError}
                </div>
              ) : null}

              <div>
                <h3 className="text-[14px] font-semibold text-slate-50">
                  Uploaded File
                </h3>
                <div className="mt-2 flex items-center gap-3 rounded-[11px] border border-[#33415f] bg-[#0b1120]/62 px-3 py-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[7px] bg-gradient-to-br from-rose-500 to-red-700 text-[10px] font-bold text-white">
                    {file ? fileExtension(file.name) : "FILE"}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-slate-50">
                      {file?.name ?? "No file selected"}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-500">
                      {file ? formatFileSize(file.size) : "0 KB"}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-[14px] font-semibold text-slate-50">
                  Resource Details
                </h3>
                <div className="mt-2 rounded-[14px] border border-[#33415f] bg-[#0b1120]/62 px-2 py-2">
                  <ReviewRow icon={FileText} label="Resource Title" value={resourceTitle} />
                  <ReviewRow icon={GraduationCap} label="Course / Subject" value={course} />
                  <ReviewRow icon={Folder} label="Category" value={category} />
                  <ReviewRow icon={CalendarDays} label="Semester" value={semester} />
                  <ReviewRow icon={BarChart3} label="Level" value={level} />
                  <ReviewRow
                    icon={MessageSquareText}
                    label="Description"
                    value={resourceDescription}
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-[#1a2238] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={step === 1 ? closeModal : () => setStep((current) => (current - 1) as UploadStep)}
            disabled={isUploading}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-[#33415f] bg-[#0b1120]/70 px-4 text-[13px] font-semibold text-slate-200 transition hover:border-violet-500/25 hover:bg-[#10172a]"
          >
            {step === 1 ? (
              "Cancel"
            ) : (
              <>
                <ArrowLeft className="h-4 w-4" />
                Back
              </>
            )}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((current) => (current + 1) as UploadStep)}
              disabled={isUploading || (step === 1 ? !file : !canContinueFromDetails)}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-violet-700 px-7 text-[14px] font-semibold text-white shadow-[0_14px_28px_rgba(79,70,229,0.24)] transition hover:from-indigo-400 hover:to-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={uploadFiles}
              disabled={!file || isUploading}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-[9px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-violet-700 px-7 text-[14px] font-semibold text-white shadow-[0_14px_28px_rgba(79,70,229,0.24)] transition hover:from-indigo-400 hover:to-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploading ? "Uploading..." : "Upload"}
              <Upload className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
