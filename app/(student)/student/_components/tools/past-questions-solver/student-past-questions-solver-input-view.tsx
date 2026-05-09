"use client";

import Link from "next/link";
import type { RefObject } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookOpenCheck,
  ClipboardCheck,
  FileStack,
  FileText,
  History,
  Info,
  MoreHorizontal,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

import {
  PAST_QUESTIONS_SOLVER_MAX_CHARS,
  PAST_QUESTIONS_SOLVER_MAX_USAGE,
  PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS,
  PAST_QUESTIONS_SOLVER_TIPS,
  type PastQuestionsSolverTab,
} from "./student-past-questions-solver-data";
import { StudentAiSummarizerProBadge } from "../shared/student-ai-summarizer-pro-badge";

function PastQuestionsSolverHero({ usage }: { usage: number }) {
  const usagePercent = Math.min(
    (usage / PAST_QUESTIONS_SOLVER_MAX_USAGE) * 100,
    100,
  );

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.06)] sm:rounded-[28px] sm:p-5 lg:p-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(29,155,240,0.10),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(14,165,233,0.06),transparent_28%)]" />

      <div className="relative flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-[18px] border border-[var(--student-accent-border)]/70 bg-[linear-gradient(180deg,#eef2ff_0%,#a5b4fc_100%)] shadow-[0_12px_26px_rgba(29,155,240,0.14)] sm:h-16 sm:w-16 sm:rounded-[20px] lg:h-[72px] lg:w-[72px]">
              <BookOpenCheck
                className="h-6 w-6 text-[var(--student-accent)] sm:h-7 sm:w-7 lg:h-8 lg:w-8"
                strokeWidth={2}
              />
            </div>

            <div className="min-w-0">
              <StudentAiSummarizerProBadge />

              <h1 className="mt-2 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-slate-950 sm:text-[22px] lg:text-[24px]">
                Past Questions Solver
              </h1>

              <p className="mt-1.5 max-w-[34rem] text-[13px] leading-5 text-slate-500 sm:text-[14px] sm:leading-6 lg:text-[15px]">
                Scan pasted text or an uploaded paper, review detected
                questions, then open each one for AI answers.
              </p>
            </div>
          </div>

          <div className="w-full sm:w-auto">
            <div className="inline-flex w-full items-center justify-between rounded-[16px] border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-[13px] font-semibold text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:w-auto sm:justify-start sm:rounded-full sm:bg-slate-50 sm:px-4">
              <span className="text-slate-500">Usage</span>
              <span className="ml-2 text-slate-900">
                <span className="text-[var(--student-accent)]">{usage}</span> /{" "}
                {PAST_QUESTIONS_SOLVER_MAX_USAGE}
              </span>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
            <span>Usage Progress</span>
            <span>{Math.round(usagePercent)}%</span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/80">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#1d9bf0_0%,#1d9bf0_55%,#0ea5e9_100%)] transition-all duration-300"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function StudentPastQuestionsSolverInputView({
  inputTab,
  courseCode,
  examYear,
  questionText,
  uploadedFile,
  usage,
  isDragging,
  isScanning,
  showMoreMenu,
  fileInputRef,
  onInputTabChange,
  onCourseCodeChange,
  onExamYearChange,
  onQuestionTextChange,
  onFileChange,
  onUploadedFileClear,
  onDraggingChange,
  onMoreMenuToggle,
  onReset,
  onScan,
}: {
  inputTab: PastQuestionsSolverTab;
  courseCode: string;
  examYear: string;
  questionText: string;
  uploadedFile: File | null;
  usage: number;
  isDragging: boolean;
  isScanning: boolean;
  showMoreMenu: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onInputTabChange: (tab: PastQuestionsSolverTab) => void;
  onCourseCodeChange: (value: string) => void;
  onExamYearChange: (value: string) => void;
  onQuestionTextChange: (value: string) => void;
  onFileChange: (file: File) => void;
  onUploadedFileClear: () => void;
  onDraggingChange: (value: boolean) => void;
  onMoreMenuToggle: () => void;
  onReset: () => void;
  onScan: () => void;
}) {
  const scanDisabled =
    isScanning ||
    usage >= PAST_QUESTIONS_SOLVER_MAX_USAGE ||
    (inputTab === "question" &&
      questionText.trim().length < PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS) ||
    (inputTab === "upload" && !uploadedFile);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href="/student/tools"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-600 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <Bookmark className="h-4 w-4" strokeWidth={2} />
          </button>
          <div className="relative">
            <button
              type="button"
              aria-expanded={showMoreMenu}
              onClick={onMoreMenuToggle}
              className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition ${
                showMoreMenu
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-[#e2e8f0] bg-white text-slate-500 hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
              }`}
            >
              <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
            </button>
            {showMoreMenu ? (
              <div className="absolute right-0 top-12 z-20 w-[200px] overflow-hidden rounded-[16px] border border-[#e2e8f0] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.12)]">
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <History className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                  Scan history
                </button>
                <button
                  type="button"
                  onClick={onReset}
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

      <PastQuestionsSolverHero usage={usage} />

      <div className="flex border-b border-[#e2e8f0]">
        {(["question", "upload"] as PastQuestionsSolverTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onInputTabChange(tab)}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 pb-3 pt-1 text-[14px] font-semibold transition-colors ${
              inputTab === tab
                ? "border-[var(--student-accent)] text-[var(--student-accent)]"
                : "border-transparent text-slate-400"
            }`}
          >
            {tab === "question" ? (
              <ClipboardCheck className="h-4 w-4" strokeWidth={2} />
            ) : (
              <FileText className="h-4 w-4" strokeWidth={2} />
            )}
            {tab === "question" ? "Text" : "Upload PDF"}
          </button>
        ))}
      </div>

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
        {inputTab === "question" ? (
          <>
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                  Course code
                </span>
                <input
                  value={courseCode}
                  onChange={(event) => onCourseCodeChange(event.target.value)}
                  placeholder="CSC 203"
                  className="h-11 w-full rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-3.5 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-[var(--student-accent-border)] focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                  Exam year
                </span>
                <input
                  value={examYear}
                  onChange={(event) => onExamYearChange(event.target.value)}
                  placeholder="2023"
                  className="h-11 w-full rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-3.5 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-[var(--student-accent-border)] focus:bg-white"
                />
              </label>
            </div>
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[13px] font-semibold text-slate-800">
                Paste question text
              </span>
              <span className="text-[12px] text-slate-400">
                Min {PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS} · {questionText.length} /{" "}
                {PAST_QUESTIONS_SOLVER_MAX_CHARS.toLocaleString()}
              </span>
            </div>
            <textarea
              value={questionText}
              onChange={(event) =>
                onQuestionTextChange(
                  event.target.value.slice(0, PAST_QUESTIONS_SOLVER_MAX_CHARS),
                )
              }
              rows={8}
              placeholder="Paste a full past question paper or multiple questions..."
              className="w-full resize-none rounded-[14px] border border-[#e2e8f0] bg-slate-50 p-4 text-[14px] leading-relaxed text-slate-700 outline-none placeholder:text-slate-400 transition focus:border-[var(--student-accent-border)] focus:bg-white"
            />
          </>
        ) : (
          <>
            {!uploadedFile ? (
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  onDraggingChange(true);
                }}
                onDragLeave={() => onDraggingChange(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  onDraggingChange(false);
                  const file = event.dataTransfer.files[0];
                  if (file) onFileChange(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-[16px] border-[1.5px] border-dashed p-8 text-center transition-colors ${
                  isDragging
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
                    : "border-[#e2e8f0] hover:border-[var(--student-accent-border)] hover:bg-slate-50"
                }`}
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[14px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
                  <Upload className="h-6 w-6 text-[var(--student-accent)]" strokeWidth={1.8} />
                </div>
                <p className="mb-1.5 text-[15px] font-semibold text-slate-900">
                  Drop your past question PDF here
                </p>
                <p className="mb-5 text-[13px] text-slate-500">
                  PDF, PNG, and JPG files are supported.
                </p>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-4 py-2 text-[13px] font-medium text-[var(--student-accent)] transition-colors hover:bg-[var(--student-accent-soft)]"
                >
                  <FileStack className="h-3.5 w-3.5" strokeWidth={2} />
                  Choose file
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3.5 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
                  <FileText className="h-5 w-5 text-[var(--student-accent)]" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-slate-900">
                    {uploadedFile.name}
                  </p>
                  <p className="text-[12px] text-slate-400">
                    {(uploadedFile.size / 1024 / 1024).toFixed(1)} MB ready to scan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onUploadedFileClear}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-400 transition-colors hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/png,image/jpeg"
              className="hidden"
              onChange={(event) => {
                if (event.target.files?.[0]) onFileChange(event.target.files[0]);
              }}
            />
          </>
        )}

        <button
          type="button"
          onClick={onScan}
          disabled={scanDisabled}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] py-3 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" strokeWidth={2} />
          {isScanning ? "Scanning..." : "Scan for questions"}
        </button>
      </div>

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        <div className="mb-4 flex items-center gap-2.5">
          <Info className="h-[18px] w-[18px] text-[var(--student-accent)]" strokeWidth={2} />
          <span className="text-[14px] font-semibold text-slate-900">
            Quick tips
          </span>
        </div>
        <div className="divide-y divide-[#f1f5f9]">
          {PAST_QUESTIONS_SOLVER_TIPS.map(({ icon: Icon, text }, index) => (
            <div
              key={index}
              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#e2e8f0] bg-slate-50">
                <Icon className="h-[15px] w-[15px] text-[var(--student-accent)]" strokeWidth={2} />
              </div>
              <p className="pt-1 text-[13px] leading-relaxed text-slate-500">
                {text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
