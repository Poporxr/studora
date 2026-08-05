"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Globe2,
  Loader2,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Upload,
  Users,
  X,
} from "lucide-react";

import type { StudentResourceUploadCourseOption } from "@/lib/student-resource-upload-options";
import { useToast } from "@/components/providers/toast-provider";
import { clampRateLimitedInput, clientRateLimitedFetch } from "@/lib/client-rate-limit";
import { resourceUploadTextSchema } from "@/lib/resource-upload-validation";
import { useStudentMobileNavVisibility } from "../_components/use-student-mobile-nav-visibility";

type UploadStep = 1 | 2 | 3;
type SelectOption = { label: string; value: string };
type CourseOption = StudentResourceUploadCourseOption;
type ResolveCourseResult =
  | {
      course: {
        code: string;
        departmentId: string | null;
        id: string;
        isVerified: boolean;
        levelId: string | null;
        title: string;
      };
      created: boolean;
      matchType: "crowdsourced" | "existing" | "template";
      suggestions?: CourseOption[];
    }
  | {
      code: string;
      matchType: "needs_title";
      needsTitle: true;
      suggestions?: CourseOption[];
    };

const categoryOptions = [
  "Lecture Notes",
  "Past Questions",
  "Slides",
  "Textbook",
  "Lab Manual",
];
const semesterOptions = ["1st Semester", "2nd Semester", "General"];
const looksLikeCourseCode = /^[a-zA-Z]{2,}\s*\d{2,}$/;
const STEPS = [
  { number: 1, label: "File" },
  { number: 2, label: "Details" },
  { number: 3, label: "Review" },
];
const MAX_UPLOAD_SIZE = 50 * 1024 * 1024;

function formatSemester(value: number | null | undefined) {
  if (!value) return "General";
  const suffix = value === 1 ? "st" : value === 2 ? "nd" : value === 3 ? "rd" : "th";
  return `${value}${suffix} Semester`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Could not submit this resource.";
}

function getCourseLabel(course: { code: string; title: string }) {
  return `${course.code} - ${course.title}`;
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
      if (!event.lengthComputable || event.total <= 0) { onProgress(null); return; }
      onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      const elapsedSeconds = Math.max((performance.now() - startedAt) / 1000, 0.1);
      const uploadedMb = event.loaded / 1024 / 1024;
      onUploadStats({ elapsedSeconds, mbps: uploadedMb / elapsedSeconds });
    };
    request.upload.onload = () => { onProgress(100); };
    request.onerror = () => { reject(new Error("Direct storage upload failed. Check R2 CORS and try again.")); };
    request.onabort = () => { reject(new Error("Upload cancelled.")); };
    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new Error("Could not upload this file to storage."));
        return;
      }
      resolve();
    };
    request.send(file);
  });
  return { abort: () => request.abort(), promise };
}

async function parseJsonResponse<T>(response: Response) {
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error ?? "Could not submit this resource.");
  return payload;
}

async function getPresignedUpload(file: File) {
  const response = await fetch("/api/student/resource-submissions/presign", {
    body: JSON.stringify({ fileName: file.name, fileSize: file.size, mimeType: file.type || "application/octet-stream" }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  return parseJsonResponse<PresignedUploadPayload>(response);
}

async function searchCourses(query: string) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("search", query.trim());
  const response = await clientRateLimitedFetch(
    `/api/student/courses${params.size > 0 ? `?${params.toString()}` : ""}`,
    { cache: "no-store" },
    {
      dedupe: true,
      key: `student-courses:${query.trim().toLowerCase() || "initial"}`,
      limit: 30,
      minIntervalMs: 250,
      windowMs: 60_000,
    },
  );
  const payload = await parseJsonResponse<{ courses?: CourseOption[] }>(response);
  return payload.courses ?? [];
}

async function resolveCourse(payload: { code: string; title?: string }) {
  const response = await clientRateLimitedFetch(
    "/api/student/courses/resolve",
    {
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    },
    {
      key: "student-course-resolve",
      limit: 15,
      minIntervalMs: 500,
      windowMs: 60_000,
    },
  );
  return parseJsonResponse<ResolveCourseResult>(response);
}

async function getFileChecksum(file: File) {
  if (!crypto.subtle) throw new Error("Your browser does not support secure file hashing.");
  const fileBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", fileBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// ── Step indicator ────────────────────────────────────────────────────────────
function StepIndicator({ currentStep }: { currentStep: UploadStep }) {
  return (
    <div className="flex items-center">
      {STEPS.map((step, index) => {
        const done = currentStep > step.number;
        const active = currentStep === step.number;
        return (
          <div key={step.number} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black transition-all duration-200 ${
                  done
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                    : active
                      ? "bg-slate-950 text-white shadow-[0_0_0_3px_rgba(15,23,42,0.12)] dark:bg-white dark:text-slate-950 dark:shadow-[0_0_0_3px_rgba(255,255,255,0.12)]"
                      : "bg-slate-100 text-slate-400 dark:bg-white/[0.06] dark:text-slate-600"
                }`}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : step.number}
              </span>
              <span
                className={`text-[10px] font-bold leading-none transition-colors ${
                  active
                    ? "text-slate-950 dark:text-white"
                    : done
                      ? "text-slate-500 dark:text-slate-500"
                      : "text-slate-300 dark:text-slate-700"
                }`}
              >
                {step.label}
              </span>
            </div>
            {index < STEPS.length - 1 ? (
              <div
                className={`mx-3 mb-4 h-px w-10 transition-colors duration-200 sm:w-14 ${
                  done ? "bg-slate-950 dark:bg-white" : "bg-slate-100 dark:bg-white/[0.06]"
                }`}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

// ── Field label ───────────────────────────────────────────────────────────────
function FieldLabel({ children, optional }: { children: React.ReactNode; optional?: boolean }) {
  return (
    <label className="flex items-center gap-1 text-[10.5px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">
      {children}
      {optional ? (
        <span className="font-semibold normal-case text-slate-300 dark:text-slate-700"> optional</span>
      ) : (
        <span className="text-red-400">*</span>
      )}
    </label>
  );
}

// ── Input base ────────────────────────────────────────────────────────────────
function InputBase({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-10 w-full rounded-[10px] border border-slate-200/80 bg-white px-3 text-[13px] font-semibold text-slate-900 outline-none transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:ring-white/10 ${className}`}
      {...props}
    />
  );
}

// ── Select field ──────────────────────────────────────────────────────────────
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
          className="h-10 w-full appearance-none rounded-[10px] border border-slate-200/80 bg-white px-3 pr-8 text-[13px] font-semibold text-slate-900 outline-none transition-all focus:border-slate-400 focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-100 dark:focus:border-white/20 dark:focus:ring-white/10"
        >
          {options.map((option) => (
            <option key={option.value || option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-600" />
      </div>
    </div>
  );
}

// ── PDF chip ──────────────────────────────────────────────────────────────────
function CoursePickerField({
  courseSearchInput,
  courseSearchLoading,
  courseSearchOptions,
  inlineError,
  onAddCourse,
  onClearCourse,
  onSearchChange,
  onSelectCourse,
  selectedCourseId,
  selectedCourseLabel,
}: {
  courseSearchInput: string;
  courseSearchLoading: boolean;
  courseSearchOptions: CourseOption[];
  inlineError: string;
  onAddCourse: () => void;
  onClearCourse: () => void;
  onSearchChange: (value: string) => void;
  onSelectCourse: (course: CourseOption) => void;
  selectedCourseId: string;
  selectedCourseLabel: string;
}) {
  const trimmedQuery = courseSearchInput.trim();
  const normalizedQuery = trimmedQuery.replace(/[\s_-]+/g, "").toLowerCase();
  const hasExactMatch = courseSearchOptions.some(
    (course) => course.code.toLowerCase() === normalizedQuery,
  );
  const canOfferCreate =
    trimmedQuery.length >= 3 &&
    looksLikeCourseCode.test(trimmedQuery) &&
    !hasExactMatch;
  const showSearchResults = trimmedQuery.length >= 2;
  const visibleCourses = showSearchResults
    ? courseSearchOptions.slice(0, 6)
    : [];

  return (
    <div className="space-y-2 sm:col-span-2">
      <FieldLabel>Course / Subject</FieldLabel>
      {selectedCourseLabel ? (
        <div className="flex items-center gap-2 rounded-[12px] border border-slate-200/80 bg-white px-3 py-2.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">
            <Check className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <p className="min-w-0 flex-1 truncate text-[12.5px] font-black text-slate-900 dark:text-white">
            {selectedCourseLabel}
          </p>
          <button
            type="button"
            onClick={onClearCourse}
            className="text-[11.5px] font-black text-slate-400 transition hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-300"
          >
            Change
          </button>
        </div>
      ) : null}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-600" strokeWidth={2.2} />
        <input
          value={courseSearchInput}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search courses or type a code..."
          className="h-10 w-full rounded-[10px] border border-slate-200/80 bg-white px-9 text-[13px] font-semibold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:ring-white/10"
        />
        {courseSearchLoading ? (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400 dark:text-slate-600" strokeWidth={2.2} />
        ) : null}
      </div>
      {inlineError ? (
        <p className="rounded-[10px] border border-red-200/80 bg-red-50 px-3 py-2 text-[12px] font-bold text-red-600 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-200">
          {inlineError}
        </p>
      ) : null}
      <div className="rounded-[14px] border border-slate-200/80 bg-white p-2 dark:border-white/[0.08] dark:bg-white/[0.03]">
        {!showSearchResults ? (
          <p className="px-2 py-3 text-[12px] font-semibold leading-5 text-slate-400 dark:text-slate-600">
            Type at least 2 characters to search by course code or title. This keeps the list usable as your catalog grows.
          </p>
        ) : null}
        {showSearchResults && visibleCourses.length === 0 && !canOfferCreate ? (
          <p className="px-3 py-6 text-center text-[12px] font-bold text-slate-400 dark:text-slate-600">
            {courseSearchLoading
              ? "Searching..."
              : trimmedQuery
                ? "No courses match your search."
                : "No courses found."}
          </p>
        ) : null}
        {visibleCourses.length > 0 ? (
          <div className="grid gap-1">
            {visibleCourses.map((course) => {
          const selected = selectedCourseId === course.id;
          return (
            <button
              key={course.id}
              type="button"
              onClick={() => onSelectCourse(course)}
              className={`flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left transition ${
                selected
                  ? "bg-[var(--student-accent-soft)]"
                  : "hover:bg-slate-50 dark:hover:bg-white/[0.06]"
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-500">
                {course.isVerified ? (
                  <ShieldCheck className="h-4 w-4" strokeWidth={2.2} />
                ) : (
                  <Users className="h-4 w-4" strokeWidth={2.2} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-black text-slate-900 dark:text-white">
                  {course.code}
                </span>
                <span className="mt-0.5 block truncate text-[11.5px] font-semibold text-slate-500 dark:text-slate-500">
                  {course.title}
                </span>
              </span>
              {selected ? (
                <Check className="h-4 w-4 shrink-0 text-[var(--student-accent)]" strokeWidth={2.6} />
              ) : null}
            </button>
          );
        })}
          </div>
        ) : null}
        {showSearchResults && courseSearchOptions.length > visibleCourses.length ? (
          <p className="px-2 pb-1 pt-2 text-[11px] font-bold text-slate-400 dark:text-slate-600">
            Showing top {visibleCourses.length} matches. Keep typing to narrow the results.
          </p>
        ) : null}
        {canOfferCreate ? (
          <button
            type="button"
            onClick={onAddCourse}
            className="mt-1 flex w-full items-center gap-2 rounded-[12px] border border-dashed border-[var(--student-accent)] bg-[var(--student-accent-soft)] px-3 py-2.5 text-left text-[12.5px] font-black text-[var(--student-accent)] transition hover:brightness-95"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Add &quot;{trimmedQuery.replace(/[\s_-]+/g, "").toUpperCase()}&quot; as a new course
          </button>
        ) : null}
      </div>
    </div>
  );
}

function PdfChip({ name, size, onRemove }: { name: string; size: string; onRemove?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-[12px] border border-slate-200/80 bg-white px-3 py-2.5 shadow-[0_1px_4px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-white/[0.04]">
      <span className="relative flex h-9 w-7 shrink-0 items-center justify-center rounded-[6px] bg-red-500 text-[8.5px] font-black text-white">
        <span className="absolute right-0 top-0 h-2 w-2 rounded-bl-[3px] rounded-tr-[6px] bg-red-300" />
        PDF
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-bold text-slate-900 dark:text-white">{name}</p>
        <p className="text-[11px] font-medium text-slate-400 dark:text-slate-600">{size}</p>
      </div>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove file"
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

// ── Main upload component ─────────────────────────────────────────────────────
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
  const [courseLabel, setCourseLabel] = useState(courses[0] ? getCourseLabel(courses[0]) : "");
  const [courseSearchInput, setCourseSearchInput] = useState("");
  const [courseSearchQuery, setCourseSearchQuery] = useState("");
  const [courseSearchOptions, setCourseSearchOptions] = useState<CourseOption[]>(courses);
  const [courseSearchLoading, setCourseSearchLoading] = useState(false);
  const [courseInlineError, setCourseInlineError] = useState("");
  const [titlePromptCode, setTitlePromptCode] = useState("");
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [resolvingCourse, setResolvingCourse] = useState(false);
  const [category, setCategory] = useState(categoryOptions[0]);
  const [semester, setSemester] = useState(formatSemester(courses[0]?.semester));
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<"finalizing" | "idle" | "preparing" | "uploading">("idle");
  const [uploadProgress, setUploadProgress] = useState<number | null>(0);
  const [uploadStats, setUploadStats] = useState<{ elapsedSeconds: number; mbps: number } | null>(null);

  useStudentMobileNavVisibility(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setCourseSearchQuery(courseSearchInput), 300);
    return () => window.clearTimeout(timer);
  }, [courseSearchInput]);

  useEffect(() => {
    let cancelled = false;
    searchCourses(courseSearchQuery)
      .then((nextCourses) => {
        if (!cancelled) setCourseSearchOptions(nextCourses);
      })
      .catch((error) => {
        if (!cancelled) {
          setCourseInlineError(
            error instanceof Error ? error.message : "Could not search courses.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCourseSearchLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseSearchQuery]);

  const allCourseOptions = useMemo(() => {
    const byId = new Map<string, CourseOption>();
    for (const course of [...courses, ...courseSearchOptions]) {
      byId.set(course.id, course);
    }
    return Array.from(byId.values());
  }, [courseSearchOptions, courses]);

  const selectedCourse = allCourseOptions.find((course) => course.id === courseId);
  const fileName = selectedFile?.name ?? "No file selected";
  const fileSize = useMemo(() => {
    if (!selectedFile) return "Select a file to continue";
    const mb = selectedFile.size / 1024 / 1024;
    return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
  }, [selectedFile]);

  const canContinueFromFile = Boolean(selectedFile);
  const canSubmit =
    Boolean(selectedFile) &&
    resourceUploadTextSchema.safeParse({ category, courseId, courseLabel, description, semester, title }).success;

  function goNext() { if (step < 3) setStep((step + 1) as UploadStep); }
  function goBack() { if (step > 1) setStep((step - 1) as UploadStep); }

  function handleFile(file: File | null | undefined) {
    if (!file) return;
    if (file.size > MAX_UPLOAD_SIZE) { setErrorMessage("Upload a file smaller than 50 MB."); return; }
    setSelectedFile(file);
    setErrorMessage("");
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim());
    }
  }

  function selectCourse(course: CourseOption) {
    setCourseId(course.id);
    setCourseLabel(getCourseLabel(course));
    setCourseInlineError("");
    setTitlePromptCode("");
    setNewCourseTitle("");
    setCourseSearchInput("");
    setCourseSearchQuery("");
    setSemester(formatSemester(course.semester));
  }

  function clearCourseSelection() {
    setCourseId("");
    setCourseLabel("");
    setCourseSearchInput("");
    setCourseSearchQuery("");
    setCourseInlineError("");
  }

  async function handleAddCourse() {
    const code = courseSearchInput.trim();
    setResolvingCourse(true);
    setCourseInlineError("");
    try {
      const result = await resolveCourse({ code });
      if ("needsTitle" in result) {
        setTitlePromptCode(result.code);
        setNewCourseTitle("");
        return;
      }
      const course = {
        ...result.course,
        label: getCourseLabel(result.course),
        semester: null,
      };
      setCourseSearchOptions((current) => [course, ...current.filter((item) => item.id !== course.id)]);
      selectCourse(course);
    } catch (error) {
      setCourseInlineError(error instanceof Error ? error.message : "Could not add that course.");
    } finally {
      setResolvingCourse(false);
    }
  }

  async function handleSubmitCourseTitle() {
    if (!titlePromptCode || resolvingCourse) return;
    setResolvingCourse(true);
    setCourseInlineError("");
    try {
      const result = await resolveCourse({ code: titlePromptCode, title: newCourseTitle });
      if ("needsTitle" in result) return;
      const course = {
        ...result.course,
        label: getCourseLabel(result.course),
        semester: null,
      };
      setCourseSearchOptions((current) => [course, ...current.filter((item) => item.id !== course.id)]);
      selectCourse(course);
    } catch (error) {
      setCourseInlineError(error instanceof Error ? error.message : "Could not add that course.");
    } finally {
      setResolvingCourse(false);
    }
  }

  async function submitResource() {
    if (!selectedFile || !canSubmit || isSubmitting) {
      const parsedFields = resourceUploadTextSchema.safeParse({ category, courseId, courseLabel, description, semester, title });
      if (!selectedFile) { setErrorMessage("A file is required."); }
      else if (!parsedFields.success) { setErrorMessage(parsedFields.error.issues[0]?.message ?? "Check your upload details."); }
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
      const completeResponse = await fetch("/api/student/resource-submissions/complete", {
        body: JSON.stringify({
          category, courseId, description: description.trim(), checksum,
          courseLabel,
          fileKey: presignedUpload.fileKey, fileName: presignedUpload.fileName,
          fileSize: selectedFile.size, mimeType: selectedFile.type || "application/octet-stream",
          semester, title: title.trim(),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = await parseJsonResponse<{ notificationSent?: boolean }>(completeResponse);
      setSubmitted(true);
      showToast({
        description: payload.notificationSent === false
          ? "Upload saved, but the in-app notification could not be sent."
          : "We sent it to admin review and added an in-app notification.",
        title: "Resource submitted",
        variant: "success",
      });
      onClose();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      uploadRequestRef.current = null;
      setIsSubmitting(false);
      setUploadPhase("idle");
    }
  }

  function cancelUpload() { uploadRequestRef.current?.abort(); }

  return (
    <div className="fixed inset-0 z-[141] flex h-dvh flex-col bg-[#f5f5f5] dark:bg-[#0d0d0d] md:items-center md:justify-center md:bg-black/30 md:p-6 md:backdrop-blur-sm">
      <div className="flex min-h-0 w-full flex-1 flex-col bg-[#f5f5f5] pb-[env(safe-area-inset-bottom,0px)] dark:bg-[#0d0d0d] md:max-h-[min(860px,calc(100dvh-3rem))] md:max-w-[680px] md:flex-none md:overflow-hidden md:rounded-[24px] md:border md:border-slate-200/80 md:bg-white md:pb-0 md:shadow-[0_16px_48px_rgba(15,23,42,0.14)] dark:md:border-white/[0.06] dark:md:bg-[#111]">

        {/* Header */}
        <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-slate-200/80 px-4 dark:border-white/[0.06] md:px-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
          <h1 className="text-[13px] font-black tracking-tight text-slate-900 dark:text-white">
            Upload Resource
          </h1>
          <span className="h-8 w-8" />
        </header>

        {/* Step indicator */}
        <div className="flex shrink-0 justify-center border-b border-slate-200/80 py-3.5 dark:border-white/[0.06]">
          <StepIndicator currentStep={step} />
        </div>

        {/* Main content */}
        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
          <div className="mx-auto w-full max-w-[560px] space-y-3.5">

            {/* Step 1 — File */}
            {step === 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]); }}
                  className={`flex w-full flex-col items-center justify-center gap-3 rounded-[18px] border-2 border-dashed px-6 py-10 text-center transition-all duration-200 ${
                    dragging
                      ? "border-slate-400 bg-slate-100 dark:border-white/30 dark:bg-white/[0.06]"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.12] dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-[14px] transition-colors ${
                    dragging
                      ? "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300"
                      : "bg-slate-100 text-slate-400 dark:bg-white/[0.06] dark:text-slate-600"
                  }`}>
                    <CloudUpload className="h-6 w-6" strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="text-[13.5px] font-bold text-slate-800 dark:text-slate-200">
                      Drop your file here, or{" "}
                      <span className="text-slate-950 underline underline-offset-2 dark:text-white">browse</span>
                    </p>
                    <p className="mt-1 text-[11.5px] font-medium text-slate-400 dark:text-slate-600">
                      PDF, DOCX, PPTX, TXT, ZIP — max 50 MB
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
                  <PdfChip name={fileName} size={fileSize} onRemove={() => setSelectedFile(null)} />
                ) : null}

                {errorMessage ? (
                  <div className="flex items-center gap-2.5 rounded-[12px] border border-red-200/80 bg-red-50 px-3.5 py-3 dark:border-red-500/20 dark:bg-red-500/10">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
                    <p className="text-[12px] font-bold text-red-600 dark:text-red-300">{errorMessage}</p>
                  </div>
                ) : null}

                <div className="flex items-center gap-3 rounded-[12px] border border-slate-200/80 bg-white px-3.5 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                  <Shield className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-600" strokeWidth={2} />
                  <p className="text-[11.5px] font-semibold leading-[1.5] text-slate-500 dark:text-slate-500">
                    Resources are reviewed before going public. Your upload helps the community.
                  </p>
                </div>
              </>
            ) : null}

            {/* Step 2 — Details */}
            {step === 2 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <FieldLabel>Title</FieldLabel>
                  <InputBase
                    value={title}
                    onChange={(e) => setTitle(clampRateLimitedInput(e.target.value, 140))}
                    placeholder="e.g. Data Structures Lecture Notes"
                  />
                </div>
                <CoursePickerField
                  courseSearchInput={courseSearchInput}
                  courseSearchLoading={courseSearchLoading || resolvingCourse}
                  courseSearchOptions={courseSearchOptions}
                  inlineError={courseInlineError}
                  onAddCourse={handleAddCourse}
                  onClearCourse={clearCourseSelection}
                  onSearchChange={(value) => {
                    setCourseSearchInput(value);
                    setCourseSearchLoading(true);
                    setCourseInlineError("");
                  }}
                  onSelectCourse={selectCourse}
                  selectedCourseId={courseId}
                  selectedCourseLabel={courseLabel}
                />
                {titlePromptCode ? (
                  <div className="space-y-2 rounded-[14px] border border-slate-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-white/[0.03] sm:col-span-2">
                    <div>
                      <p className="text-[12.5px] font-black text-slate-900 dark:text-white">
                        Name {titlePromptCode}
                      </p>
                      <p className="mt-0.5 text-[11.5px] font-semibold text-slate-500 dark:text-slate-500">
                        This course is not in the catalog yet.
                      </p>
                    </div>
                    <InputBase
                      value={newCourseTitle}
                      onChange={(event) => setNewCourseTitle(clampRateLimitedInput(event.target.value, 120))}
                      placeholder="e.g. Data Structures and Algorithms"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTitlePromptCode("");
                          setNewCourseTitle("");
                        }}
                        className="h-9 flex-1 rounded-[10px] border border-slate-200/80 bg-white text-[12px] font-black text-slate-600 transition hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.07]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitCourseTitle}
                        disabled={newCourseTitle.trim().length < 3 || resolvingCourse}
                        className="inline-flex h-9 flex-[1.4] items-center justify-center gap-2 rounded-[10px] bg-slate-950 text-[12px] font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                      >
                        {resolvingCourse ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        Add {titlePromptCode}
                      </button>
                    </div>
                  </div>
                ) : null}
                <SelectField
                  label="Category"
                  value={category}
                  onChange={setCategory}
                  options={categoryOptions.map((o) => ({ label: o, value: o }))}
                />
                <SelectField
                  label="Semester"
                  value={semester}
                  onChange={setSemester}
                  options={semesterOptions.map((o) => ({ label: o, value: o }))}
                />
                <div className="space-y-1.5 sm:col-span-2">
                  <FieldLabel>Description</FieldLabel>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(clampRateLimitedInput(e.target.value, 300))}
                    rows={5}
                    placeholder="Describe this resource in 25 to 300 characters..."
                    className="w-full resize-none rounded-[10px] border border-slate-200/80 bg-white px-3 py-2.5 text-[13px] font-semibold leading-[1.65] text-slate-900 outline-none transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:ring-white/10"
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium text-slate-400 dark:text-slate-600">
                      Minimum 25 characters.
                    </p>
                    <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-600">
                      {description.length}
                      <span className="text-slate-300 dark:text-slate-700">/300</span>
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Step 3 — Review */}
            {step === 3 ? (
              <div className="space-y-3">
                {/* File */}
                <div className="overflow-hidden rounded-[14px] border border-slate-200/80 bg-white dark:border-white/[0.06] dark:bg-white/[0.03]">
                  <div className="border-b border-slate-200/80 px-4 py-2.5 dark:border-white/[0.06]">
                    <p className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">File</p>
                  </div>
                  <div className="px-3 py-3">
                    <PdfChip name={fileName} size={fileSize} />
                  </div>
                </div>

                {/* Details */}
                <div className="overflow-hidden rounded-[14px] border border-slate-200/80 bg-white dark:border-white/[0.06] dark:bg-white/[0.03]">
                  <div className="border-b border-slate-200/80 px-4 py-2.5 dark:border-white/[0.06]">
                    <p className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">Details</p>
                  </div>
                  <dl className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                    {[
                      { label: "Title", value: title },
                      { label: "Course", value: selectedCourse ? getCourseLabel(selectedCourse) : courseLabel || "General resource" },
                      { label: "Category", value: category },
                      { label: "Semester", value: semester },
                    ].map(({ label, value }) => (
                      <div key={label} className="grid grid-cols-[96px_1fr] items-start gap-3 px-4 py-2.5">
                        <dt className="text-[11.5px] font-semibold text-slate-400 dark:text-slate-600">{label}</dt>
                        <dd className="text-[12px] font-bold text-slate-900 dark:text-white">{value}</dd>
                      </div>
                    ))}
                    <div className="grid grid-cols-[96px_1fr] items-start gap-3 px-4 py-2.5">
                      <dt className="text-[11.5px] font-semibold text-slate-400 dark:text-slate-600">Description</dt>
                      <dd className="text-[12px] font-medium leading-[1.6] text-slate-600 dark:text-slate-400">{description}</dd>
                    </div>
                  </dl>
                </div>

                {/* Review notice */}
                <div className="flex items-center gap-3 rounded-[14px] border border-slate-200/80 bg-white px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">
                    <Globe2 className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                  <div>
                    <p className="text-[12px] font-bold text-slate-900 dark:text-white">Campus review</p>
                    <p className="text-[11px] font-medium text-slate-400 dark:text-slate-600">Visible after admin approval</p>
                  </div>
                </div>

                {/* Error */}
                {errorMessage ? (
                  <div className="flex items-center gap-2.5 rounded-[12px] border border-red-200/80 bg-red-50 px-3.5 py-3 dark:border-red-500/20 dark:bg-red-500/10">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
                    <p className="text-[12px] font-bold text-red-600 dark:text-red-300">{errorMessage}</p>
                  </div>
                ) : null}

                {/* Upload progress */}
                {isSubmitting ? (
                  <div className="rounded-[14px] border border-slate-200/80 bg-white px-4 py-4 dark:border-white/[0.06] dark:bg-white/[0.03]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">
                          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-black text-slate-900 dark:text-white">
                            {uploadPhase === "preparing"
                              ? "Preparing upload"
                              : uploadPhase === "finalizing"
                                ? "Completing submission"
                                : "Uploading file"}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400 dark:text-slate-600">
                            {uploadPhase === "preparing"
                              ? "Requesting a secure storage link..."
                              : uploadPhase === "finalizing"
                                ? "Upload complete. Sending details for review..."
                                : selectedFile?.name}
                          </p>
                        </div>
                      </div>
                      {uploadProgress !== null ? (
                        <span className="shrink-0 text-[12px] font-black tabular-nums text-slate-950 dark:text-white">
                          {uploadProgress}%
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
                      <div
                        className={`h-full rounded-full bg-slate-950 transition-all duration-200 dark:bg-white ${
                          uploadProgress === null ? "w-1/2 animate-pulse" : ""
                        }`}
                        style={{ width: uploadProgress === null ? undefined : `${Math.max(uploadProgress, 4)}%` }}
                      />
                    </div>
                    {uploadStats ? (
                      <div className="mt-2 flex items-center justify-between gap-3 text-[11px] font-bold text-slate-400 dark:text-slate-600">
                        <span>{uploadStats.mbps.toFixed(uploadStats.mbps >= 10 ? 0 : 1)} MB/s</span>
                        <span>{Math.round(uploadStats.elapsedSeconds)}s elapsed</span>
                      </div>
                    ) : null}
                    {uploadPhase === "uploading" ? (
                      <button
                        type="button"
                        onClick={cancelUpload}
                        className="mt-3 text-[11.5px] font-bold text-slate-400 transition hover:text-red-500 dark:text-slate-600 dark:hover:text-red-400"
                      >
                        Cancel upload
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {/* Success */}
                {submitted ? (
                  <div className="flex items-center gap-2.5 rounded-[12px] border border-emerald-200/80 bg-emerald-50 px-3.5 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <p className="text-[12px] font-bold text-emerald-700 dark:text-emerald-400">
                      Submitted for review. You will be notified once it is live.
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </main>

        {/* Footer */}
        <footer className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-3 dark:border-white/[0.06] dark:bg-[#111] md:px-6">
          <div className="mx-auto flex w-full max-w-[560px] gap-2.5">
            {step > 1 ? (
              <button
                type="button"
                onClick={goBack}
                disabled={isSubmitting}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-slate-200/80 bg-white text-[13px] font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.07]"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={2} />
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
              className="flex h-10 flex-[2] items-center justify-center gap-2 rounded-[10px] bg-slate-950 text-[13px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {step === 3 ? (
                <>
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" strokeWidth={2.2} />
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
                <>Continue <ChevronRight className="h-4 w-4" strokeWidth={2.2} /></>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
