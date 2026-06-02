"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Globe2,
  Loader2,
  Shield,
  Upload,
  X,
} from "lucide-react";

import type { StudentResourceUploadCourseOption } from "@/lib/student-resource-upload-options";
import { useToast } from "@/components/providers/toast-provider";
import { clampRateLimitedInput } from "@/lib/client-rate-limit";
import { resourceUploadTextSchema } from "@/lib/resource-upload-validation";

import { useStudentMobileNavVisibility } from "../_components/use-student-mobile-nav-visibility";

type UploadStep = 1 | 2 | 3;

type SelectOption = {
  label: string;
  value: string;
};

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

const MAX_UPLOAD_SIZE = 50 * 1024 * 1024;

function formatSemester(value: number | null | undefined) {
  if (!value) {
    return "General";
  }

  const suffix =
    value === 1 ? "st" : value === 2 ? "nd" : value === 3 ? "rd" : "th";

  return `${value}${suffix} Semester`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Could not submit this resource.";
}

type PresignedUploadPayload = {
  fileKey: string;
  fileName: string;
  uploadHeaders: Record<string, string>;
  uploadUrl: string;
};

function uploadFileToR2({
  file,
  onProgress,
  onUploadStats,
  presignedUpload,
}: {
  file: File;
  onUploadStats: (stats: { elapsedSeconds: number; mbps: number }) => void;
  onProgress: (progress: number | null) => void;
  presignedUpload: PresignedUploadPayload;
}) {
  const request = new XMLHttpRequest();
  const startedAt = performance.now();
  const promise = new Promise<void>((resolve, reject) => {
    request.open("PUT", presignedUpload.uploadUrl);

    for (const [key, value] of Object.entries(presignedUpload.uploadHeaders)) {
      request.setRequestHeader(key, value);
    }

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) {
        onProgress(null);
        return;
      }

      onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      const elapsedSeconds = Math.max((performance.now() - startedAt) / 1000, 0.1);
      const uploadedMb = event.loaded / 1024 / 1024;

      onUploadStats({
        elapsedSeconds,
        mbps: uploadedMb / elapsedSeconds,
      });
    };

    request.upload.onload = () => {
      onProgress(100);
    };

    request.onerror = () => {
      reject(new Error("Direct storage upload failed. Check R2 CORS and try again."));
    };

    request.onabort = () => {
      reject(new Error("Upload cancelled."));
    };

    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new Error("Could not upload this file to storage."));
        return;
      }

      resolve();
    };

    request.send(file);
  });

  return {
    abort: () => request.abort(),
    promise,
  };
}

async function parseJsonResponse<T>(response: Response) {
  const payload = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(payload.error ?? "Could not submit this resource.");
  }

  return payload;
}

async function getPresignedUpload(file: File) {
  const response = await fetch("/api/student/resource-submissions/presign", {
    body: JSON.stringify({
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "application/octet-stream",
    }),
    headers: {
      "Content-Type": "application/json",
    },
    method: "POST",
  });

  return parseJsonResponse<PresignedUploadPayload>(response);
}

async function getFileChecksum(file: File) {
  if (!crypto.subtle) {
    throw new Error("Your browser does not support secure file hashing.");
  }

  const fileBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", fileBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));

  return hashArray
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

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
            {index < STEPS.length - 1 ? (
              <div
                className={`mx-2 mb-4 h-px w-12 transition-colors duration-300 sm:w-16 ${
                  done
                    ? "bg-[var(--student-accent)]"
                    : "bg-slate-100 dark:bg-[var(--student-surface-muted)]"
                }`}
              />
            ) : null}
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
    <label className="flex items-center gap-1 text-[11.5px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
      {children}
      {optional ? (
        <span className="font-medium normal-case text-slate-400"> optional</span>
      ) : (
        <span className="text-[var(--student-accent)]">*</span>
      )}
    </label>
  );
}

function InputBase({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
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
  options: SelectOption[];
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
          {options.map((option) => (
            <option key={option.value || option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  );
}

function PdfChip({
  name,
  size,
  onRemove,
}: {
  name: string;
  size: string;
  onRemove?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-alt)]">
      <span className="relative flex h-9 w-7 shrink-0 items-center justify-center rounded-[6px] bg-red-500 text-[9px] font-black text-white">
        <span className="absolute right-0 top-0 h-2 w-2 rounded-bl-[4px] rounded-tr-[6px] bg-red-300" />
        FILE
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-bold text-slate-900 dark:text-white">
          {name}
        </p>
        <p className="text-[11px] font-medium text-slate-400">{size}</p>
      </div>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove file"
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-[var(--student-surface-muted)] dark:hover:text-[var(--student-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function StudentDashboardUploadClient({
  courses,
  onClose,
}: {
  courses: StudentResourceUploadCourseOption[];
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadRequestRef = useRef<{ abort: () => void } | null>(null);
  const [step, setStep] = useState<UploadStep>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [category, setCategory] = useState(categoryOptions[0]);
  const [semester, setSemester] = useState(formatSemester(courses[0]?.semester));
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<
    "finalizing" | "idle" | "preparing" | "uploading"
  >("idle");
  const [uploadProgress, setUploadProgress] = useState<number | null>(0);
  const [uploadStats, setUploadStats] = useState<{
    elapsedSeconds: number;
    mbps: number;
  } | null>(null);

  useStudentMobileNavVisibility(true);

  const courseOptions = useMemo<SelectOption[]>(() => {
    if (courses.length === 0) {
      return [{ label: "General resource", value: "" }];
    }

    return courses.map((course) => ({
      label: course.label,
      value: course.id,
    }));
  }, [courses]);

  const selectedCourse = courses.find((course) => course.id === courseId);
  const fileName = selectedFile?.name ?? "No file selected";
  const fileSize = useMemo(() => {
    if (!selectedFile) {
      return "Select a file to continue";
    }

    const mb = selectedFile.size / 1024 / 1024;

    return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
  }, [selectedFile]);

  const canContinueFromFile = Boolean(selectedFile);
  const canSubmit =
    Boolean(selectedFile) &&
    resourceUploadTextSchema.safeParse({
      category,
      courseId,
      description,
      semester,
      title,
    }).success;

  function goNext() {
    if (step < 3) {
      setStep((step + 1) as UploadStep);
    }
  }

  function goBack() {
    if (step > 1) {
      setStep((step - 1) as UploadStep);
    }
  }

  function closeUpload() {
    onClose();
  }

  function handleFile(file: File | null | undefined) {
    if (!file) {
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      setErrorMessage("Upload a file smaller than 50 MB.");
      return;
    }

    setSelectedFile(file);
    setErrorMessage("");

    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim());
    }
  }

  function handleCourseChange(nextCourseId: string) {
    setCourseId(nextCourseId);

    const nextCourse = courses.find((course) => course.id === nextCourseId);

    if (nextCourse) {
      setSemester(formatSemester(nextCourse.semester));
    }
  }

  async function submitResource() {
    if (!selectedFile || !canSubmit || isSubmitting) {
      const parsedFields = resourceUploadTextSchema.safeParse({
        category,
        courseId,
        description,
        semester,
        title,
      });

      if (!selectedFile) {
        setErrorMessage("A file is required.");
      } else if (!parsedFields.success) {
        setErrorMessage(
          parsedFields.error.issues[0]?.message ?? "Check your upload details.",
        );
      }

      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setUploadPhase("preparing");
    setUploadProgress(0);
    setUploadStats(null);

    try {
      const checksum = await getFileChecksum(selectedFile);
      const presignedUpload = await getPresignedUpload(selectedFile);
      const uploadRequest = uploadFileToR2({
        file: selectedFile,
        onProgress: setUploadProgress,
        onUploadStats: setUploadStats,
        presignedUpload,
      });

      uploadRequestRef.current = uploadRequest;
      setUploadPhase("uploading");
      await uploadRequest.promise;
      uploadRequestRef.current = null;
      setUploadPhase("finalizing");

      const completeResponse = await fetch(
        "/api/student/resource-submissions/complete",
        {
          body: JSON.stringify({
            category,
            courseId,
            description: description.trim(),
            checksum,
            fileKey: presignedUpload.fileKey,
            fileName: presignedUpload.fileName,
            fileSize: selectedFile.size,
            mimeType: selectedFile.type || "application/octet-stream",
            semester,
            title: title.trim(),
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
        },
      );
      const payload = await parseJsonResponse<{
        notificationSent?: boolean;
      }>(completeResponse);

      setSubmitted(true);
      showToast({
        description:
          payload.notificationSent === false
            ? "Upload saved, but the in-app notification could not be sent."
            : "We sent it to admin review and added an in-app notification.",
        title: "Resource submitted",
        variant: "success",
      });
      closeUpload();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      uploadRequestRef.current = null;
      setIsSubmitting(false);
      setUploadPhase("idle");
    }
  }

  function cancelUpload() {
    uploadRequestRef.current?.abort();
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--student-app-bg)] md:items-center md:justify-center md:bg-slate-950/55 md:p-6 md:backdrop-blur-sm">
      <div className="flex min-h-0 w-full flex-1 flex-col bg-[var(--student-app-bg)] md:max-h-[min(860px,calc(100vh-3rem))] md:max-w-[720px] md:flex-none md:overflow-hidden md:rounded-[28px] md:border md:border-white/15 md:shadow-[0_24px_80px_rgba(15,23,42,0.36)]">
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

        <span className="h-8 w-8" />
      </header>

      <div className="flex shrink-0 justify-center border-b border-slate-100 py-3 dark:border-[var(--student-border)]">
        <StepIndicator currentStep={step} />
      </div>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
        <div className="mx-auto w-full max-w-[600px] space-y-4">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 ${
                  dragging
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] dark:bg-[var(--student-accent-soft)]"
                    : "border-slate-200 bg-slate-50/60 hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)]/50 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-alt)] dark:hover:border-[var(--student-accent-border)]/40 dark:hover:bg-[var(--student-accent-soft)]"
                }`}
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-colors ${
                    dragging
                      ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)] dark:bg-[var(--student-accent-soft)]"
                      : "bg-white text-slate-400 shadow-sm dark:bg-[var(--student-surface)] dark:text-[var(--student-text-soft)]"
                  }`}
                >
                  <CloudUpload className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-[13.5px] font-bold text-slate-800 dark:text-slate-200">
                    Drop your file here, or{" "}
                    <span className="text-[var(--student-accent)] dark:text-[var(--student-accent)]">
                      browse
                    </span>
                  </p>
                  <p className="mt-1 text-[11.5px] font-medium text-slate-400">
                    PDF, DOCX, PPTX, TXT, ZIP - max 50 MB
                  </p>
                </div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />

              {selectedFile ? (
                <PdfChip
                  name={fileName}
                  size={fileSize}
                  onRemove={() => setSelectedFile(null)}
                />
              ) : null}

              <div className="flex items-center gap-3 rounded-xl border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]/70 px-4 py-3 dark:border-[var(--student-accent-border)]/15 dark:bg-[var(--student-accent-soft)]">
                <Shield
                  className="h-4 w-4 shrink-0 text-[var(--student-accent)]"
                  strokeWidth={2}
                />
                <p className="text-[12px] font-semibold leading-5 text-[var(--student-accent)] dark:text-[var(--student-accent)]">
                  Resources are reviewed before going public. Your upload helps
                  the community.
                </p>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <FieldLabel>Title</FieldLabel>
                <InputBase
                  value={title}
                  onChange={(e) =>
                    setTitle(clampRateLimitedInput(e.target.value, 140))
                  }
                  placeholder="e.g. Data Structures Lecture Notes"
                />
              </div>

              <SelectField
                label="Course / Subject"
                optional={courses.length === 0}
                value={courseId}
                onChange={handleCourseChange}
                options={courseOptions}
              />
              <SelectField
                label="Category"
                value={category}
                onChange={setCategory}
                options={categoryOptions.map((option) => ({
                  label: option,
                  value: option,
                }))}
              />
              <SelectField
                label="Semester"
                value={semester}
                onChange={setSemester}
                options={semesterOptions.map((option) => ({
                  label: option,
                  value: option,
                }))}
              />

              <div className="space-y-1.5 sm:col-span-2">
                <FieldLabel>Description</FieldLabel>
                <textarea
                  value={description}
                  onChange={(e) =>
                    setDescription(clampRateLimitedInput(e.target.value, 300))
                  }
                  rows={5}
                  placeholder="Describe this resource in 25 to 300 characters..."
                  className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] font-semibold leading-[1.65] text-slate-900 outline-none transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-[var(--student-accent-border)] focus:ring-3 focus:ring-[var(--student-accent-soft)] dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:text-[var(--student-text)] dark:focus:border-[var(--student-accent-border)] dark:focus:ring-[var(--student-accent-soft)]"
                />
                <p className="text-right text-[11px] font-semibold text-slate-400">
                  {description.length}
                  <span className="text-slate-300">/300</span>
                </p>
                <p className="text-[11px] font-semibold text-slate-400">
                  Minimum 25 characters.
                </p>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-100 dark:border-[var(--student-border)]">
                <div className="border-b border-slate-100 px-4 py-3 dark:border-[var(--student-border)]">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    File
                  </p>
                </div>
                <div className="px-4 py-3">
                  <PdfChip name={fileName} size={fileSize} />
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-100 dark:border-[var(--student-border)]">
                <div className="border-b border-slate-100 px-4 py-3 dark:border-[var(--student-border)]">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Details
                  </p>
                </div>
                <dl className="divide-y divide-slate-50 dark:divide-[var(--student-border)]">
                  {[
                    { label: "Title", value: title },
                    {
                      label: "Course",
                      value: selectedCourse?.label ?? "General resource",
                    },
                    { label: "Category", value: category },
                    { label: "Semester", value: semester },
                  ].map(({ label, value }) => (
                    <div
                      key={label}
                      className="grid grid-cols-[100px_1fr] items-start gap-3 px-4 py-2.5"
                    >
                      <dt className="text-[12px] font-semibold text-slate-400">
                        {label}
                      </dt>
                      <dd className="text-[12.5px] font-bold text-slate-900 dark:text-white">
                        {value}
                      </dd>
                    </div>
                  ))}
                  <div className="grid grid-cols-[100px_1fr] items-start gap-3 px-4 py-2.5">
                    <dt className="text-[12px] font-semibold text-slate-400">
                      Description
                    </dt>
                    <dd className="text-[12px] font-medium leading-[1.6] text-slate-600 dark:text-[var(--student-text-muted)]">
                      {description}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3 dark:border-[var(--student-border)]">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--student-accent-soft)] text-[var(--student-accent)] dark:bg-[var(--student-accent-soft)] dark:text-[var(--student-accent)]">
                    <Globe2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-bold text-slate-900 dark:text-white">
                      Campus review
                    </p>
                    <p className="text-[11px] font-medium text-slate-400">
                      Visible after admin approval
                    </p>
                  </div>
                </div>
              </div>

              {errorMessage ? (
                <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-500/25 dark:bg-red-500/10">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  <p className="text-[12.5px] font-bold text-red-700 dark:text-red-300">
                    {errorMessage}
                  </p>
                </div>
              ) : null}

              {isSubmitting ? (
                <div className="rounded-xl border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]/70 px-4 py-3 dark:border-[var(--student-accent-border)]/20 dark:bg-[var(--student-accent-soft)]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[var(--student-accent)] shadow-sm dark:bg-[var(--student-surface)]">
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.4} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-black text-slate-900 dark:text-white">
                          {uploadPhase === "preparing"
                            ? "Preparing upload"
                            : uploadPhase === "finalizing"
                              ? "Completing submission"
                              : "Uploading file"}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-500 dark:text-[var(--student-text-muted)]">
                          {uploadPhase === "preparing"
                            ? "Requesting a secure storage link..."
                            : uploadPhase === "finalizing"
                              ? "Upload complete. Sending details for review..."
                            : selectedFile?.name}
                        </p>
                      </div>
                    </div>
                    {uploadProgress !== null ? (
                      <span className="shrink-0 text-[12px] font-black tabular-nums text-[var(--student-accent)]">
                        {uploadProgress}%
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/70 dark:bg-black/25">
                    <div
                      className={`h-full rounded-full bg-[var(--student-accent)] transition-all duration-200 ${
                        uploadProgress === null ? "w-1/2 animate-pulse" : ""
                      }`}
                      style={{
                        width:
                          uploadProgress === null
                            ? undefined
                            : `${Math.max(uploadProgress, 4)}%`,
                      }}
                    />
                  </div>
                  {uploadStats ? (
                    <div className="mt-2 flex items-center justify-between gap-3 text-[11px] font-bold text-slate-500 dark:text-[var(--student-text-muted)]">
                      <span>
                        {uploadStats.mbps.toFixed(uploadStats.mbps >= 10 ? 0 : 1)} MB/s
                      </span>
                      <span>
                        {Math.round(uploadStats.elapsedSeconds)}s elapsed
                      </span>
                    </div>
                  ) : null}
                  {uploadPhase === "uploading" ? (
                    <button
                      type="button"
                      onClick={cancelUpload}
                      className="mt-3 text-[11.5px] font-black text-slate-500 transition hover:text-red-600 dark:text-[var(--student-text-muted)] dark:hover:text-red-300"
                    >
                      Cancel upload
                    </button>
                  ) : null}
                </div>
              ) : null}

              {submitted ? (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/8">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-[12.5px] font-bold text-emerald-700 dark:text-emerald-400">
                    Submitted for review. You will be notified once it is live.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </main>

      <footer className="shrink-0 border-t border-slate-100 bg-white px-4 py-3 dark:border-[var(--student-border)] dark:bg-[var(--student-shell)]">
        <div className="mx-auto flex w-full max-w-[600px] gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={goBack}
              disabled={isSubmitting}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-[13px] font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:text-[var(--student-text)] dark:hover:bg-[var(--student-surface-alt)]"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>
          ) : null}
          <button
            type="button"
            onClick={step === 3 ? submitResource : goNext}
            disabled={
              (step === 1 && !canContinueFromFile) ||
              (step === 3 && (!canSubmit || isSubmitting || submitted))
            }
            className="flex h-11 flex-[2] items-center justify-center gap-2 rounded-xl bg-[var(--student-accent)] text-[13px] font-black text-white shadow-[0_8px_24px_rgba(29,155,240,0.25)] transition hover:bg-[var(--student-accent-strong)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {step === 3 ? (
              <>
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {isSubmitting
                  ? uploadPhase === "preparing"
                    ? "Preparing..."
                    : uploadPhase === "finalizing"
                    ? "Completing..."
                    : uploadProgress !== null
                      ? `Uploading ${uploadProgress}%`
                      : "Uploading..."
                  : submitted
                    ? "Submitted"
                    : "Submit"}
              </>
            ) : (
              <>
                Continue <ChevronRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </footer>
      </div>
    </div>
  );
}
