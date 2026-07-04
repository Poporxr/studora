"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  FileText,
  History,
  MoreHorizontal,
  PenLine,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { StudentBackButton } from "../../student-back-button";
import { detectAssignmentQuestions } from "@/lib/assignment-question-detection";
import { MAX_CHARS, MAX_USAGE, MIN_TEXT_CHARS } from "./student-assignment-analyzer-constants";
import { AssignmentAnalyzerHero } from "./student-assignment-analyzer-hero";
import { StepBadge } from "./student-assignment-analyzer-shared-ui";
import type { AssignmentAnalysis, DetailLevel, InputTab, PointOfView, Tone } from "./student-assignment-analyzer-types";
import {
  getTemporaryPdfStatusLabel,
  useTemporaryPdfPreparation,
} from "../shared/temporary-pdf-extraction";

export function AssignmentInputView({
  usage,
  onAnalyze,
}: {
  usage: number;
  onAnalyze: (analysis: AssignmentAnalysis) => void;
}) {
  const [inputTab, setInputTab] = useState<InputTab>("text");
  const [assignmentText, setAssignmentText] = useState("");
  const pdfPreparation = useTemporaryPdfPreparation("assignment-analyzer-upload");
  const uploadedFile = pdfPreparation.file;
  const [courseCode, setCourseCode] = useState("");
  const [wordCount, setWordCount] = useState("1500");
  const [tone, setTone] = useState<Tone>("Academic");
  const [detailLevel, setDetailLevel] = useState<DetailLevel>("Moderate");
  const [pointOfView, setPointOfView] = useState<PointOfView>("Third Person");
  const [includeReferences, setIncludeReferences] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const detectedQuestions = useMemo(
    () => detectAssignmentQuestions(assignmentText),
    [assignmentText],
  );

  const analyzeDisabled =
    isAnalyzing ||
    usage >= MAX_USAGE ||
    (inputTab === "text" && assignmentText.trim().length < MIN_TEXT_CHARS) ||
    (inputTab === "upload" &&
      (!pdfPreparation.text || pdfPreparation.isProcessing));

  const handleFile = (file: File) => {
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      setAnalysisError(null);
      void pdfPreparation.prepare(file);
      return;
    }

    setAnalysisError(
      "Image OCR will be wired in the next batch. Upload a PDF or paste the text for now.",
    );
  };

  const resetWorkspace = () => {
    setAssignmentText("");
    pdfPreparation.clear();
    setCourseCode("");
    setWordCount("1500");
    setTone("Academic");
    setDetailLevel("Moderate");
    setPointOfView("Third Person");
    setIncludeReferences(true);
    setAnalysisError(null);
    setShowMoreMenu(false);
  };

  const handleAnalyze = async () => {
    if (analyzeDisabled) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      let nextAssignmentText = assignmentText.trim();
      if (inputTab === "upload" && !pdfPreparation.text) {
        throw new Error("Wait for the PDF to finish processing before analyzing.");
      }

      const response = await fetch("/api/student/tools/assignment-analyzer/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(inputTab === "upload" && pdfPreparation.sessionId
            ? { sessionId: pdfPreparation.sessionId }
            : { input: assignmentText.trim() }),
          courseCode,
          wordCount,
          tone,
          detailLevel,
          pointOfView,
          includeReferences,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | (AssignmentAnalysis & { error?: string })
        | null;

      if (!response.ok || !payload) {
        throw new Error(payload?.error || "Could not analyze assignment.");
      }

      onAnalyze(payload);
    } catch (error) {
      setAnalysisError(
        error instanceof Error
          ? error.message
          : "Could not analyze assignment. Try again.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-4 pb-6 pt-1 sm:space-y-5">
      <div className="flex items-center justify-between">
        <StudentBackButton
          label="Back to tools"
          href="/student/tools"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        />
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Bookmark"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <Bookmark className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
          <div className="relative">
            <button
              type="button"
              aria-label="More options"
              aria-expanded={showMoreMenu}
              onClick={() => setShowMoreMenu((current) => !current)}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition ${
                showMoreMenu
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
              }`}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
            {showMoreMenu ? (
              <div className="absolute right-0 top-12 z-20 w-[210px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[var(--student-shadow)]">
                <Link
                  href="/student/tools/assignment-analyzer/history"
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <History className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                  Analysis history
                </Link>
                <button
                  type="button"
                  onClick={resetWorkspace}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                  Reset workspace
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <AssignmentAnalyzerHero usage={usage} />

      <div className="space-y-4">
        <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">
          <div className="border-b border-[var(--student-border)] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={1} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)]">
                  Enter Your Assignment
                </h2>
                <p className="mt-1 text-[13px] text-[var(--student-text-muted)]">
                  Paste the question or upload the assignment brief.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 px-4 py-4 sm:px-5">
            <div className="grid grid-cols-2 gap-2 rounded-[18px] bg-[var(--student-surface-alt)] p-1.5">
              {(
                [
                  { id: "text" as const, label: "Paste Text", icon: PenLine },
                  { id: "upload" as const, label: "Upload File", icon: Upload },
                ] satisfies { id: InputTab; label: string; icon: typeof PenLine }[]
              ).map(({ id, label, icon: Icon }) => {
                const active = inputTab === id;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setInputTab(id)}
                    className={`inline-flex items-center justify-center gap-2 rounded-[14px] px-3 py-3 text-[13px] font-semibold transition sm:text-[14px] ${
                      active
                        ? "bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)]"
                        : "bg-transparent text-[var(--student-text-muted)] hover:bg-[var(--student-surface)] hover:text-[var(--student-accent)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                    {label}
                  </button>
                );
              })}
            </div>

            {inputTab === "text" ? (
              <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3 sm:p-4">
                <textarea
                  value={assignmentText}
                  onChange={(event) =>
                    setAssignmentText(event.target.value.slice(0, MAX_CHARS))
                  }
                  rows={8}
                  placeholder="Paste your assignment question here..."
                  className="min-h-[180px] w-full resize-none bg-transparent text-[14px] leading-7 text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)] sm:min-h-[210px]"
                />
                <div className="mt-2 flex justify-end text-[12px] text-[var(--student-text-muted)]">
                  Min {MIN_TEXT_CHARS} · {assignmentText.length.toLocaleString()} /{" "}
                  {MAX_CHARS.toLocaleString()} characters
                </div>
                {detectedQuestions.length > 1 ? (
                  <div className="mt-3 rounded-[14px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-2.5">
                    <p className="text-[12.5px] font-semibold text-[var(--student-accent)]">
                      {detectedQuestions.length} questions detected
                    </p>
                    <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
                      Studora will analyze them together and add separate guidance for each question. For the sharpest result, paste one question at a time.
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-2.5 text-[12px] leading-5 text-[var(--student-text-muted)]">
                    For best results, analyze one assignment question at a time.
                  </p>
                )}
              </div>
            ) : (
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  const file = event.dataTransfer.files[0];
                  if (file) handleFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-[20px] border border-dashed p-5 text-center transition ${
                  isDragging
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
                    : "border-[var(--student-border)] bg-[var(--student-surface-alt)]"
                }`}
              >
                {uploadedFile ? (
                  <div className="flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 text-left">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                      <FileText className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[var(--student-text)]">
                        {uploadedFile.name}
                      </p>
                      <p className="text-[12px] text-[var(--student-text-muted)]">
                        {(uploadedFile.size / 1024 / 1024).toFixed(1)} MB -{" "}
                        {pdfPreparation.status === "idle"
                          ? "PDF selected"
                          : getTemporaryPdfStatusLabel(pdfPreparation.status)}
                      </p>
                    </div>
                    {pdfPreparation.isProcessing ? (
                      <div
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                        style={{
                          background: `conic-gradient(var(--student-accent) ${pdfPreparation.progress * 3.6}deg, rgba(148,163,184,0.22) 0deg)`,
                        }}
                        aria-label={`PDF preparation ${Math.round(pdfPreparation.progress)} percent`}
                      >
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--student-surface)] text-[10px] font-black text-[var(--student-accent)]">
                          {Math.round(pdfPreparation.progress)}
                        </span>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        pdfPreparation.clear();
                      }}
                      disabled={pdfPreparation.isProcessing}
                      aria-label="Remove file"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:text-rose-500"
                    >
                      <X className="h-4 w-4" strokeWidth={2.3} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                      <Upload className="h-6 w-6" strokeWidth={2} />
                    </div>
                    <p className="text-[15px] font-semibold text-[var(--student-text)]">
                      Upload an assignment brief
                    </p>
                    <p className="mt-2 text-[13px] text-[var(--student-text-muted)]">
                      PDF upload is supported here. Image OCR comes next.
                    </p>
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    if (file) {
                      handleFile(file);
                    }
                    event.currentTarget.value = "";
                  }}
                />
              </div>
            )}
          </div>
        </section>

        <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">
          <div className="border-b border-[var(--student-border)] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={2} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)]">
                  Assignment Details
                </h2>
                <p className="mt-1 text-[13px] text-[var(--student-text-muted)]">
                  Add the course code and expected word count.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 px-4 py-4 sm:grid-cols-2 sm:px-5">
            <label className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
              <span className="mb-2 block text-[12px] font-medium text-[var(--student-text-muted)]">
                Course Code
              </span>
              <input
                value={courseCode}
                onChange={(event) => setCourseCode(event.target.value)}
                placeholder="e.g. CSC 203"
                className="w-full bg-transparent text-[14px] font-semibold text-[var(--student-text)] outline-none placeholder:font-normal placeholder:text-[var(--student-text-muted)]"
              />
            </label>

            <label className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
              <span className="mb-2 block text-[12px] font-medium text-[var(--student-text-muted)]">
                Word Count
              </span>
              <div className="flex items-center gap-2">
                <input
                  value={wordCount}
                  onChange={(event) => setWordCount(event.target.value)}
                  placeholder="e.g. 1500"
                  inputMode="numeric"
                  className="min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-[var(--student-text)] outline-none placeholder:font-normal placeholder:text-[var(--student-text-muted)]"
                />
                <span className="text-[12px] font-medium text-[var(--student-text-muted)]">words</span>
              </div>
            </label>
          </div>
        </section>

        <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">
          <div className="border-b border-[var(--student-border)] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={3} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)]">
                  Writing Preferences
                </h2>
                <p className="mt-1 text-[13px] text-[var(--student-text-muted)]">
                  Choose how the guidance should be shaped.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 px-4 py-4 sm:px-5">
            {(
              [
                {
                  label: "Tone",
                  value: tone,
                  onChange: (value: string) => setTone(value as Tone),
                  options: ["Academic", "Simple", "Professional"],
                },
                {
                  label: "Detail Level",
                  value: detailLevel,
                  onChange: (value: string) => setDetailLevel(value as DetailLevel),
                  options: ["Brief", "Moderate", "Detailed"],
                },
                {
                  label: "Point of View",
                  value: pointOfView,
                  onChange: (value: string) => setPointOfView(value as PointOfView),
                  options: ["Third Person", "First Person", "Neutral"],
                },
              ] satisfies Array<{
                label: string;
                value: string;
                onChange: (value: string) => void;
                options: string[];
              }>
            ).map((field) => (
              <label
                key={field.label}
                className="grid items-center gap-2 sm:grid-cols-[150px_minmax(0,1fr)]"
              >
                <span className="text-[14px] font-medium text-[var(--student-text)]">
                  {field.label}
                </span>
                <select
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                  className="h-11 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3.5 text-[14px] font-semibold text-[var(--student-text)] outline-none transition focus:border-[var(--student-accent-border)] focus:bg-[var(--student-surface)]"
                >
                  {field.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <label className="flex items-center justify-between gap-4 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3.5 py-3">
              <span className="text-[14px] font-medium text-[var(--student-text)]">
                Include References
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={includeReferences}
                onClick={() => setIncludeReferences((current) => !current)}
                className={`flex h-7 w-12 items-center rounded-full p-1 transition ${
                  includeReferences ? "bg-[var(--student-accent)]" : "bg-[var(--student-border)]"
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition ${
                    includeReferences ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </label>
          </div>
        </section>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={analyzeDisabled}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-slate-950 px-5 py-3 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
        >
          <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
          {inputTab === "upload" && pdfPreparation.isProcessing
            ? "Preparing PDF..."
            : isAnalyzing
              ? "Analyzing Assignment..."
              : "Analyze Assignment"}
        </button>

        {(analysisError || (inputTab === "upload" ? pdfPreparation.error : null)) ? (
          <p className="rounded-[14px] border border-rose-200 bg-rose-50 px-4 py-3 text-center text-[13px] font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
            {analysisError || pdfPreparation.error}
          </p>
        ) : null}

        <p className="flex items-center justify-center gap-2 text-center text-[12px] font-medium text-[var(--student-text-muted)]">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--student-accent)]" strokeWidth={2} />
          AI suggestions only. Review your final submission before sending.
        </p>
      </div>
    </div>
  );
}
