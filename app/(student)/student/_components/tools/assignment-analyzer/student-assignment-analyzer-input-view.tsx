"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowLeft,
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
import { buildAssignmentAnalysis } from "./student-assignment-analyzer-analysis";
import { MAX_CHARS, MAX_USAGE, MIN_TEXT_CHARS } from "./student-assignment-analyzer-constants";
import { AssignmentAnalyzerHero } from "./student-assignment-analyzer-hero";
import { StepBadge } from "./student-assignment-analyzer-shared-ui";
import type { AssignmentAnalysis, DetailLevel, InputTab, PointOfView, Tone } from "./student-assignment-analyzer-types";

export function AssignmentInputView({
  usage,
  onAnalyze,
}: {
  usage: number;
  onAnalyze: (analysis: AssignmentAnalysis) => void;
}) {
  const [inputTab, setInputTab] = useState<InputTab>("text");
  const [assignmentText, setAssignmentText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [courseCode, setCourseCode] = useState("");
  const [wordCount, setWordCount] = useState("1500");
  const [tone, setTone] = useState<Tone>("Academic");
  const [detailLevel, setDetailLevel] = useState<DetailLevel>("Moderate");
  const [pointOfView, setPointOfView] = useState<PointOfView>("Third Person");
  const [includeReferences, setIncludeReferences] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const analyzeDisabled =
    isAnalyzing ||
    usage >= MAX_USAGE ||
    (inputTab === "text" && assignmentText.trim().length < MIN_TEXT_CHARS) ||
    (inputTab === "upload" && !uploadedFile);

  const handleFile = (file: File) => {
    if (file.type === "application/pdf" || file.type.startsWith("image/")) {
      setUploadedFile(file);
    }
  };

  const resetWorkspace = () => {
    setAssignmentText("");
    setUploadedFile(null);
    setCourseCode("");
    setWordCount("1500");
    setTone("Academic");
    setDetailLevel("Moderate");
    setPointOfView("Third Person");
    setIncludeReferences(true);
    setShowMoreMenu(false);
  };

  const handleAnalyze = async () => {
    if (analyzeDisabled) return;

    setIsAnalyzing(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    onAnalyze(
      buildAssignmentAnalysis({
        text: assignmentText,
        courseCode,
        wordCount,
        tone,
        detailLevel,
        pointOfView,
        includeReferences,
        fileName: uploadedFile?.name,
      }),
    );
    setIsAnalyzing(false);
  };

  return (
    <div className="space-y-4 pb-6 pt-1 sm:space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href="/student/tools"
          aria-label="Back to tools"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Bookmark"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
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
                  : "border-[#e2e8f0] bg-white text-slate-700 hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
              }`}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
            {showMoreMenu ? (
              <div className="absolute right-0 top-12 z-20 w-[210px] overflow-hidden rounded-[16px] border border-[#e2e8f0] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.12)]">
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <History className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                  Analysis history
                </button>
                <button
                  type="button"
                  onClick={resetWorkspace}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-slate-500 transition hover:bg-slate-50"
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
        <section className="rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          <div className="border-b border-[#e2e8f0] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={1} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                  Enter Your Assignment
                </h2>
                <p className="mt-1 text-[13px] text-slate-500">
                  Paste the question or upload the assignment brief.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 px-4 py-4 sm:px-5">
            <div className="grid grid-cols-2 gap-2 rounded-[18px] bg-slate-100 p-1.5">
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
                        : "bg-transparent text-slate-600 hover:bg-white hover:text-[var(--student-accent)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                    {label}
                  </button>
                );
              })}
            </div>

            {inputTab === "text" ? (
              <div className="rounded-[20px] border border-[#e2e8f0] bg-slate-50 p-3 sm:p-4">
                <textarea
                  value={assignmentText}
                  onChange={(event) =>
                    setAssignmentText(event.target.value.slice(0, MAX_CHARS))
                  }
                  rows={8}
                  placeholder="Paste your assignment question here..."
                  className="min-h-[180px] w-full resize-none bg-transparent text-[14px] leading-7 text-slate-800 outline-none placeholder:text-slate-400 sm:min-h-[210px]"
                />
                <div className="mt-2 flex justify-end text-[12px] text-slate-500">
                  Min {MIN_TEXT_CHARS} · {assignmentText.length.toLocaleString()} /{" "}
                  {MAX_CHARS.toLocaleString()} characters
                </div>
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
                    : "border-[#cbd5e1] bg-slate-50"
                }`}
              >
                {uploadedFile ? (
                  <div className="flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3 text-left">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                      <FileText className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-slate-900">
                        {uploadedFile.name}
                      </p>
                      <p className="text-[12px] text-slate-500">
                        {(uploadedFile.size / 1024 / 1024).toFixed(1)} MB ready
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setUploadedFile(null);
                      }}
                      aria-label="Remove file"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-slate-50 text-slate-500 transition hover:text-rose-500"
                    >
                      <X className="h-4 w-4" strokeWidth={2.3} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                      <Upload className="h-6 w-6" strokeWidth={2} />
                    </div>
                    <p className="text-[15px] font-semibold text-slate-900">
                      Upload an assignment brief
                    </p>
                    <p className="mt-2 text-[13px] text-slate-500">
                      PDF, PNG, and JPG files are supported.
                    </p>
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,image/png,image/jpeg"
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files?.[0]) {
                      handleFile(event.target.files[0]);
                    }
                  }}
                />
              </div>
            )}
          </div>
        </section>

        <section className="rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          <div className="border-b border-[#e2e8f0] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={2} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                  Assignment Details
                </h2>
                <p className="mt-1 text-[13px] text-slate-500">
                  Add the course code and expected word count.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 px-4 py-4 sm:grid-cols-2 sm:px-5">
            <label className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-3.5">
              <span className="mb-2 block text-[12px] font-medium text-slate-500">
                Course Code
              </span>
              <input
                value={courseCode}
                onChange={(event) => setCourseCode(event.target.value)}
                placeholder="e.g. CSC 203"
                className="w-full bg-transparent text-[14px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
              />
            </label>

            <label className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-3.5">
              <span className="mb-2 block text-[12px] font-medium text-slate-500">
                Word Count
              </span>
              <div className="flex items-center gap-2">
                <input
                  value={wordCount}
                  onChange={(event) => setWordCount(event.target.value)}
                  placeholder="e.g. 1500"
                  inputMode="numeric"
                  className="min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
                />
                <span className="text-[12px] font-medium text-slate-500">words</span>
              </div>
            </label>
          </div>
        </section>

        <section className="rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          <div className="border-b border-[#e2e8f0] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={3} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                  Writing Preferences
                </h2>
                <p className="mt-1 text-[13px] text-slate-500">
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
                <span className="text-[14px] font-medium text-slate-700">
                  {field.label}
                </span>
                <select
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                  className="h-11 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-3.5 text-[14px] font-semibold text-slate-900 outline-none transition focus:border-[var(--student-accent-border)] focus:bg-white"
                >
                  {field.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <label className="flex items-center justify-between gap-4 rounded-[16px] border border-[#e2e8f0] bg-slate-50 px-3.5 py-3">
              <span className="text-[14px] font-medium text-slate-700">
                Include References
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={includeReferences}
                onClick={() => setIncludeReferences((current) => !current)}
                className={`flex h-7 w-12 items-center rounded-full p-1 transition ${
                  includeReferences ? "bg-[var(--student-accent)]" : "bg-slate-300"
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-[16px] bg-[var(--student-accent)] px-5 py-3.5 text-[15px] font-bold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
          {isAnalyzing ? "Analyzing Assignment..." : "Analyze Assignment"}
        </button>

        <p className="flex items-center justify-center gap-2 text-center text-[12px] font-medium text-slate-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--student-accent)]" strokeWidth={2} />
          AI suggestions only. Review your final submission before sending.
        </p>
      </div>
    </div>
  );
}
