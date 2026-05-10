"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Globe2,
  Lock,
  Shield,
  Upload,
  X,
} from "lucide-react";

import { useStudentMobileNavVisibility } from "../../_components/use-student-mobile-nav-visibility";

type UploadStep = 1 | 2 | 3;

const courseOptions = [
  "CSC 203 - Data Structures",
  "MTH 201 - Linear Algebra",
  "PHY 101 - Mechanics",
  "BCH 212 - Enzymology",
];

const categoryOptions = [
  "Lecture Notes",
  "Past Questions",
  "Slides",
  "Textbook",
  "Lab Manual",
];

const semesterOptions = ["1st Semester", "2nd Semester", "General"];

const STEPS = [
  { number: 1, label: "File" },
  { number: 2, label: "Details" },
  { number: 3, label: "Review" },
];

function StepIndicator({ currentStep }: { currentStep: UploadStep }) {
  return (
    <div className="flex items-center gap-0">
      {STEPS.map((step, index) => {
        const done = currentStep > step.number;
        const active = currentStep === step.number;
        return (
          <div key={step.number} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black transition-all duration-300 ${
                  done
                    ? "bg-[var(--student-accent)] text-white"
                    : active
                    ? "bg-[var(--student-accent)] text-white shadow-[0_0_0_3px_rgba(29,155,240,0.18)]"
                    : "bg-slate-100 text-slate-400 dark:bg-[var(--student-surface-muted)] dark:text-[var(--student-text-soft)]"
                }`}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : step.number}
              </span>
              <span
                className={`text-[10px] font-bold leading-none transition-colors ${
                  active
                    ? "text-[var(--student-accent)] dark:text-[var(--student-accent)]"
                    : done
                    ? "text-slate-500 dark:text-slate-400"
                    : "text-slate-300 dark:text-[var(--student-text-soft)]"
                }`}
              >
                {step.label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div
                className={`mx-2 mb-4 h-px w-12 transition-colors duration-300 sm:w-16 ${
                  done ? "bg-[var(--student-accent)]" : "bg-slate-100 dark:bg-[var(--student-surface-muted)]"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function FieldLabel({
  children,
  optional,
}: {
  children: React.ReactNode;
  optional?: boolean;
}) {
  return (
    <label className="flex items-center gap-1 text-[11.5px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
      {children}
      {optional ? (
        <span className="normal-case font-medium text-slate-400"> · optional</span>
      ) : (
        <span className="text-[var(--student-accent)]">*</span>
      )}
    </label>
  );
}

function InputBase({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-900 outline-none transition-all duration-150 placeholder:font-normal placeholder:text-slate-400 focus:border-[var(--student-accent-border)] focus:ring-3 focus:ring-[var(--student-accent-soft)] dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:text-[var(--student-text)] dark:placeholder:text-[var(--student-text-soft)] dark:focus:border-[var(--student-accent-border)] dark:focus:ring-[var(--student-accent-soft)] ${className}`}
      {...props}
    />
  );
}

function SelectField({
  label,
  optional,
  value,
  onChange,
  options,
}: {
  label: string;
  optional?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div className="space-y-1.5">
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-[13px] font-semibold text-slate-900 outline-none transition-all duration-150 focus:border-[var(--student-accent-border)] focus:ring-3 focus:ring-[var(--student-accent-soft)] dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:text-[var(--student-text)] dark:focus:border-[var(--student-accent-border)] dark:focus:ring-[var(--student-accent-soft)]"
        >
          {options.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  );
}

function PdfChip({ name, size, onRemove }: { name: string; size: string; onRemove?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-alt)]">
      <span className="relative flex h-9 w-7 shrink-0 items-center justify-center rounded-[6px] bg-red-500 text-[9px] font-black text-white">
        <span className="absolute right-0 top-0 h-2 w-2 rounded-bl-[4px] rounded-tr-[6px] bg-red-300" />
        PDF
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-bold text-slate-900 dark:text-white">{name}</p>
        <p className="text-[11px] font-medium text-slate-400">{size}</p>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove file"
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-[var(--student-surface-muted)] dark:hover:text-[var(--student-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function StudentDashboardUploadClient() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<UploadStep>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("Data Structures Notes");
  const [course, setCourse] = useState(courseOptions[0]);
  const [category, setCategory] = useState(categoryOptions[0]);
  const [semester, setSemester] = useState("2nd Semester");
  const [description, setDescription] = useState(
    "Comprehensive lecture notes covering all key topics of Data Structures including arrays, linked lists, stacks, queues, trees, and graphs.",
  );
  const [submitted, setSubmitted] = useState(false);
  const [dragging, setDragging] = useState(false);

  useStudentMobileNavVisibility(true);

  const fileName = selectedFile?.name ?? "Data Structures Notes.pdf";
  const fileSize = useMemo(() => {
    if (!selectedFile) return "2.4 MB";
    const mb = selectedFile.size / 1024 / 1024;
    return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
  }, [selectedFile]);

  const canContinueFromFile = Boolean(selectedFile) || fileName.length > 0;
  const canSubmit = title.trim().length > 0 && course.trim().length > 0 && semester.trim().length > 0 && description.trim().length > 0;

  const goNext = () => { if (step < 3) setStep((step + 1) as UploadStep); };
  const goBack = () => { if (step > 1) setStep((step - 1) as UploadStep); };
  const closeUpload = () => {
    const canReturnInApp =
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      (window.history.state?.idx > 0 ||
        document.referrer.startsWith(window.location.origin));

    if (canReturnInApp) {
      router.back();
      return;
    }

    router.replace("/student/home");
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--student-app-bg)]">
      {/* ── Header ── */}
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-slate-100 px-4 dark:border-[var(--student-border)] md:px-6">
        <button
          type="button"
          onClick={closeUpload}
          aria-label="Close upload"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-[var(--student-text-muted)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text)]"
        >
          <X className="h-4 w-4" strokeWidth={2.5} />
        </button>

        <div className="flex flex-col items-center gap-0.5">
          <h1 className="text-[13px] font-black tracking-tight text-slate-900 dark:text-white">
            Upload Resource
          </h1>
        </div>

        {/* Spacer mirror */}
        <span className="h-8 w-8" />
      </header>

      {/* ── Step indicator ── */}
      <div className="flex shrink-0 justify-center border-b border-slate-100 py-3 dark:border-[var(--student-border)]">
        <StepIndicator currentStep={step} />
      </div>

      {/* ── Main ── */}
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
        <div className="mx-auto w-full max-w-[600px] space-y-4">

          {/* ── Step 1: File ── */}
          {step === 1 && (
            <>
              {/* Drop zone */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) setSelectedFile(file);
                }}
                className={`flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 ${
                  dragging
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] dark:bg-[var(--student-accent-soft)]"
                    : "border-slate-200 bg-slate-50/60 hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)]/50 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-alt)] dark:hover:border-[var(--student-accent-border)]/40 dark:hover:bg-[var(--student-accent-soft)]"
                }`}
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-colors ${
                    dragging ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)] dark:bg-[var(--student-accent-soft)]" : "bg-white text-slate-400 shadow-sm dark:bg-[var(--student-surface)] dark:text-[var(--student-text-soft)]"
                  }`}
                >
                  <CloudUpload className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-[13.5px] font-bold text-slate-800 dark:text-slate-200">
                    Drop your file here, or{" "}
                    <span className="text-[var(--student-accent)] dark:text-[var(--student-accent)]">browse</span>
                  </p>
                  <p className="mt-1 text-[11.5px] font-medium text-slate-400">
                    PDF, DOCX, PPTX, TXT · max 50 MB
                  </p>
                </div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />

              {/* Selected file */}
              <PdfChip name={fileName} size={fileSize} onRemove={() => setSelectedFile(null)} />

              {/* Info banner */}
              <div className="flex items-center gap-3 rounded-xl border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]/70 px-4 py-3 dark:border-[var(--student-accent-border)]/15 dark:bg-[var(--student-accent-soft)]">
                <Shield className="h-4 w-4 shrink-0 text-[var(--student-accent)]" strokeWidth={2} />
                <p className="text-[12px] font-semibold leading-5 text-[var(--student-accent)] dark:text-[var(--student-accent)]">
                  Resources are reviewed before going public. Your upload helps the community.
                </p>
              </div>
            </>
          )}

          {/* ── Step 2: Details ── */}
          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <FieldLabel>Title</FieldLabel>
                <InputBase
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Data Structures Lecture Notes"
                />
              </div>

              <SelectField label="Course / Subject" value={course} onChange={setCourse} options={courseOptions} />
              <SelectField label="Category" value={category} onChange={setCategory} options={categoryOptions} />
              <SelectField label="Semester" value={semester} onChange={setSemester} options={semesterOptions} />

              <div className="space-y-1.5 sm:col-span-2">
                <FieldLabel>Description</FieldLabel>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 300))}
                  rows={5}
                  placeholder="Briefly describe what this resource covers…"
                  className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] font-semibold leading-[1.65] text-slate-900 outline-none transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-[var(--student-accent-border)] focus:ring-3 focus:ring-[var(--student-accent-soft)] dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:text-[var(--student-text)] dark:focus:border-[var(--student-accent-border)] dark:focus:ring-[var(--student-accent-soft)]"
                />
                <p className="text-right text-[11px] font-semibold text-slate-400">
                  {description.length}<span className="text-slate-300">/300</span>
                </p>
              </div>
            </div>
          )}

          {/* ── Step 3: Review ── */}
          {step === 3 && (
            <div className="space-y-3">
              {/* File */}
              <div className="rounded-xl border border-slate-100 dark:border-[var(--student-border)]">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-[var(--student-border)]">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">File</p>
                </div>
                <div className="px-4 py-3">
                  <PdfChip name={fileName} size={fileSize} />
                </div>
              </div>

              {/* Metadata */}
              <div className="rounded-xl border border-slate-100 dark:border-[var(--student-border)] overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-[var(--student-border)]">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Details</p>
                </div>
                <dl className="divide-y divide-slate-50 dark:divide-[var(--student-border)]">
                  {[
                    { label: "Title", value: title },
                    { label: "Course", value: course },
                    { label: "Category", value: category },
                    { label: "Semester", value: semester },
                  ].map(({ label, value }) => (
                    <div key={label} className="grid grid-cols-[100px_1fr] items-start gap-3 px-4 py-2.5">
                      <dt className="text-[12px] font-semibold text-slate-400">{label}</dt>
                      <dd className="text-[12.5px] font-bold text-slate-900 dark:text-white">{value}</dd>
                    </div>
                  ))}
                  <div className="grid grid-cols-[100px_1fr] items-start gap-3 px-4 py-2.5">
                    <dt className="text-[12px] font-semibold text-slate-400">Description</dt>
                    <dd className="text-[12px] font-medium leading-[1.6] text-slate-600 dark:text-[var(--student-text-muted)]">{description}</dd>
                  </div>
                </dl>
              </div>

              {/* Visibility */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3 dark:border-[var(--student-border)]">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--student-accent-soft)] text-[var(--student-accent)] dark:bg-[var(--student-accent-soft)] dark:text-[var(--student-accent)]">
                    <Globe2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-bold text-slate-900 dark:text-white">Public</p>
                    <p className="text-[11px] font-medium text-slate-400">Visible to all campus students</p>
                  </div>
                </div>
                <button type="button" className="flex items-center gap-1 text-[11.5px] font-bold text-[var(--student-accent)] dark:text-[var(--student-accent)]">
                  <Lock className="h-3 w-3" />
                  Change
                </button>
              </div>

              {/* Success */}
              {submitted && (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/8">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-[12.5px] font-bold text-emerald-700 dark:text-emerald-400">
                    Submitted for review. You will be notified once it is live.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="shrink-0 border-t border-slate-100 bg-white px-4 py-3 dark:border-[var(--student-border)] dark:bg-[var(--student-shell)]">
        <div className="mx-auto flex w-full max-w-[600px] gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={goBack}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-[13px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:text-[var(--student-text)] dark:hover:bg-[var(--student-surface-alt)]"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={step === 3 ? () => setSubmitted(true) : goNext}
            disabled={(step === 1 && !canContinueFromFile) || (step === 3 && !canSubmit)}
            className="flex h-11 flex-[2] items-center justify-center gap-2 rounded-xl bg-[var(--student-accent)] text-[13px] font-black text-white shadow-[0_8px_24px_rgba(29,155,240,0.25)] transition hover:bg-[var(--student-accent-soft)]0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {step === 3 ? (
              <><Upload className="h-4 w-4" /> Submit</>
            ) : (
              <>Continue <ChevronRight className="h-4 w-4" /></>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
