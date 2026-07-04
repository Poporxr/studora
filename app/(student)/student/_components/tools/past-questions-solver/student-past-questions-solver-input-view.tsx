"use client";

import type { RefObject } from "react";
import {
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

import { StudentBackButton } from "../../student-back-button";
import {
  PAST_QUESTIONS_SOLVER_MAX_CHARS,
  PAST_QUESTIONS_SOLVER_MAX_USAGE,
  PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS,
  PAST_QUESTIONS_SOLVER_TIPS,
  type PastQuestionsSolverTab,
} from "./student-past-questions-solver-data";
import { StudentAiSummarizerProBadge } from "../shared/student-ai-summarizer-pro-badge";

function PastQuestionsSolverHero({ usage }: { usage: number }) {
  const usagePercent = Math.min((usage / PAST_QUESTIONS_SOLVER_MAX_USAGE) * 100, 100);

  return (
    <section className="overflow-hidden rounded-[18px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          {/* Icon + text */}
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-slate-100 dark:bg-white/[0.06] sm:h-14 sm:w-14 sm:rounded-[16px]">
              <BookOpenCheck
                className="h-5 w-5 text-slate-600 dark:text-slate-400 sm:h-6 sm:w-6"
                strokeWidth={2}
              />
            </div>
            <div className="min-w-0">
              <StudentAiSummarizerProBadge />
              <h1 className="mt-1.5 text-[17px] font-black leading-tight tracking-tight text-slate-950 dark:text-white sm:text-[20px]">
                Past Questions Solver
              </h1>
              <p className="mt-1 max-w-[32rem] text-[12.5px] leading-5 text-slate-400 dark:text-slate-600 sm:text-[13px] sm:leading-[1.6]">
                Scan pasted text or an uploaded paper, review detected questions, then open each one for AI answers.
              </p>
            </div>
          </div>

          {/* Usage badge */}
          <div className="shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-[12px] font-semibold dark:border-white/[0.06] dark:bg-white/[0.04]">
              <span className="text-slate-400 dark:text-slate-600">Usage</span>
              <span className="text-slate-900 dark:text-white">
                <span className="font-black text-[var(--student-accent)]">{usage}</span>
                {" / "}
                {PAST_QUESTIONS_SOLVER_MAX_USAGE}
              </span>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">
            <span>Usage Progress</span>
            <span>{Math.round(usagePercent)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-slate-950 transition-all duration-300 dark:bg-white"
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
    (inputTab === "question" && questionText.trim().length < PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS) ||
    (inputTab === "upload" && !uploadedFile);

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <StudentBackButton
          label="Back to tools"
          href="/student/tools"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-500 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:text-slate-800 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-500 dark:hover:border-white/[0.12] dark:hover:text-slate-300"
        />
        <div className="flex gap-2">
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-400 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:text-slate-700 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-600 dark:hover:border-white/[0.12] dark:hover:text-slate-400"
          >
            <Bookmark className="h-[15px] w-[15px]" strokeWidth={2} />
          </button>
          <div className="relative">
            <button
              type="button"
              aria-expanded={showMoreMenu}
              onClick={onMoreMenuToggle}
              className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition ${
                showMoreMenu
                  ? "border-slate-300 bg-slate-100 text-slate-700 dark:border-white/[0.12] dark:bg-white/[0.07] dark:text-slate-300"
                  : "border-slate-200/80 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-600 dark:hover:border-white/[0.12] dark:hover:text-slate-400"
              }`}
            >
              <MoreHorizontal className="h-[15px] w-[15px]" strokeWidth={2} />
            </button>
            {showMoreMenu ? (
              <div className="absolute right-0 top-11 z-20 w-[192px] overflow-hidden rounded-[14px] border border-slate-200/80 bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:border-white/[0.06] dark:bg-[#1a1a1a]">
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2.5 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.06]"
                >
                  <History className="h-[15px] w-[15px] text-slate-400 dark:text-slate-600" strokeWidth={2} />
                  Scan history
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2.5 text-[12.5px] font-semibold text-slate-500 transition hover:bg-slate-50 dark:text-slate-500 dark:hover:bg-white/[0.06]"
                >
                  <RotateCcw className="h-[15px] w-[15px]" strokeWidth={2} />
                  Reset workspace
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <PastQuestionsSolverHero usage={usage} />

      {/* Tab switcher */}
      <div className="flex border-b border-slate-200/80 dark:border-white/[0.06]">
        {(["question", "upload"] as PastQuestionsSolverTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onInputTabChange(tab)}
            className={`relative flex flex-1 items-center justify-center gap-2 pb-3 pt-1 text-[13px] font-bold transition-colors ${
              inputTab === tab
                ? "text-slate-950 dark:text-white"
                : "text-slate-400 hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-400"
            }`}
          >
            {tab === "question" ? (
              <ClipboardCheck className="h-[14px] w-[14px]" strokeWidth={inputTab === tab ? 2.8 : 2.2} />
            ) : (
              <FileText className="h-[14px] w-[14px]" strokeWidth={inputTab === tab ? 2.8 : 2.2} />
            )}
            {tab === "question" ? "Text" : "Upload PDF"}
            {inputTab === tab ? (
              <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-t-full bg-slate-950 dark:bg-white" />
            ) : null}
          </button>
        ))}
      </div>

      {/* Input card */}
      <div className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <div className="p-4 sm:p-5">
          {inputTab === "question" ? (
            <>
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[10.5px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">
                    Course code
                  </span>
                  <input
                    value={courseCode}
                    onChange={(event) => onCourseCodeChange(event.target.value)}
                    placeholder="CSC 203"
                    className="h-10 w-full rounded-[10px] border border-slate-200/80 bg-[#f5f5f5] px-3 text-[13.5px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:bg-white/[0.06]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[10.5px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">
                    Exam year
                  </span>
                  <input
                    value={examYear}
                    onChange={(event) => onExamYearChange(event.target.value)}
                    placeholder="2023"
                    className="h-10 w-full rounded-[10px] border border-slate-200/80 bg-[#f5f5f5] px-3 text-[13.5px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:bg-white/[0.06]"
                  />
                </label>
              </div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200">
                  Paste question text
                </span>
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-600">
                  Min {PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS} · {questionText.length} / {PAST_QUESTIONS_SOLVER_MAX_CHARS.toLocaleString()}
                </span>
              </div>
              <textarea
                value={questionText}
                onChange={(event) =>
                  onQuestionTextChange(event.target.value.slice(0, PAST_QUESTIONS_SOLVER_MAX_CHARS))
                }
                rows={8}
                placeholder="Paste a full past question paper or multiple questions..."
                className="w-full resize-none rounded-[10px] border border-slate-200/80 bg-[#f5f5f5] p-3.5 text-[13.5px] leading-relaxed text-slate-700 outline-none placeholder:text-slate-400 transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-300 dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:bg-white/[0.06]"
              />
            </>
          ) : (
            <>
              {!uploadedFile ? (
                <div
                  onDragOver={(event) => { event.preventDefault(); onDraggingChange(true); }}
                  onDragLeave={() => onDraggingChange(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    onDraggingChange(false);
                    const file = event.dataTransfer.files[0];
                    if (file) onFileChange(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-[14px] border-2 border-dashed p-8 text-center transition-all duration-200 ${
                    isDragging
                      ? "border-slate-400 bg-slate-100 dark:border-white/30 dark:bg-white/[0.06]"
                      : "border-slate-200/80 hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.06] dark:hover:border-white/[0.12] dark:hover:bg-white/[0.03]"
                  }`}
                >
                  <div className={`mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-[13px] transition-colors ${
                    isDragging
                      ? "bg-slate-200 dark:bg-white/10"
                      : "bg-slate-100 dark:bg-white/[0.06]"
                  }`}>
                    <Upload className={`h-5 w-5 transition-colors ${isDragging ? "text-slate-700 dark:text-slate-300" : "text-slate-400 dark:text-slate-600"}`} strokeWidth={1.8} />
                  </div>
                  <p className="mb-1 text-[14px] font-bold text-slate-800 dark:text-slate-200">
                    Drop your past question PDF here
                  </p>
                  <p className="mb-4 text-[12.5px] text-slate-400 dark:text-slate-600">
                    PDF, PNG, and JPG files are supported.
                  </p>
                  <button
                    type="button"
                    onClick={(event) => { event.stopPropagation(); fileInputRef.current?.click(); }}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-[12.5px] font-bold text-slate-700 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-white/[0.16]"
                  >
                    <FileStack className="h-3.5 w-3.5" strokeWidth={2} />
                    Choose file
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3.5 rounded-[12px] border border-slate-200/80 bg-[#f5f5f5] px-3.5 py-3 dark:border-white/[0.06] dark:bg-white/[0.04]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-slate-200 dark:bg-white/[0.08]">
                    <FileText className="h-4.5 w-4.5 text-slate-600 dark:text-slate-400" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-slate-900 dark:text-white">
                      {uploadedFile.name}
                    </p>
                    <p className="text-[11.5px] font-medium text-slate-400 dark:text-slate-600">
                      {(uploadedFile.size / 1024 / 1024).toFixed(1)} MB ready to scan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onUploadedFileClear}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.08] dark:hover:text-slate-400"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.2} />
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

          {/* Scan button */}
          <button
            type="button"
            onClick={onScan}
            disabled={scanDisabled}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-[10px] bg-slate-950 py-3 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
          >
            <Sparkles className="h-4 w-4" strokeWidth={2} />
            {isScanning ? "Scanning..." : "Scan for questions"}
          </button>
        </div>
      </div>

      {/* Tips card */}
      <div className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <div className="flex items-center gap-2.5 border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
          <Info className="h-[14px] w-[14px] text-slate-400 dark:text-slate-600" strokeWidth={2.2} />
          <span className="text-[11px] font-black uppercase tracking-[0.09em] text-slate-400 dark:text-slate-600">
            Quick tips
          </span>
        </div>
        <div className="divide-y divide-slate-100 px-4 dark:divide-white/[0.04]">
          {PAST_QUESTIONS_SOLVER_TIPS.map(({ icon: Icon, text }, index) => (
            <div key={index} className="flex items-start gap-3 py-3 first:pt-3.5 last:pb-3.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-slate-100 dark:bg-white/[0.06]">
                <Icon className="h-[13px] w-[13px] text-slate-500 dark:text-slate-500" strokeWidth={2} />
              </div>
              <p className="pt-0.5 text-[12.5px] leading-[1.6] text-slate-500 dark:text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}