"use client";

// ─────────────────────────────────────────────────────────────────────────────
// StudentPastQuestionsSolverKeyPointsBlock
// ─────────────────────────────────────────────────────────────────────────────

import { CheckCircle2, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

import type { DetectedPastQuestion } from "./student-past-questions-solver-data";
import { StudentPastQuestionsSolverDetailHeader } from "./student-past-questions-solver-detail-header";

export function StudentPastQuestionsSolverKeyPointsBlock({
  question,
}: {
  question: DetectedPastQuestion;
}) {
  return (
    <div className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
      <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
        <Sparkles className="h-[14px] w-[14px] text-slate-400 dark:text-slate-600" strokeWidth={2.2} />
        <h2 className="text-[11px] font-black uppercase tracking-[0.09em] text-slate-400 dark:text-slate-600">
          Key Points
        </h2>
      </div>
      <ul className="divide-y divide-slate-100 px-4 dark:divide-white/[0.04]">
        {question.keyPoints.map((point) => (
          <li key={point} className="flex items-start gap-3 py-3 first:pt-3.5 last:pb-3.5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300 dark:bg-slate-700" />
            <span className="text-[13px] leading-[1.65] text-slate-600 dark:text-slate-400">{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// StudentPastQuestionsSolverConfidenceBlock
// ─────────────────────────────────────────────────────────────────────────────

export function StudentPastQuestionsSolverConfidenceBlock() {
  return (
    <div className="flex items-center gap-3 rounded-[12px] border border-slate-200/80 bg-white px-4 py-3 shadow-[0_1px_4px_rgba(15,23,42,0.04)] dark:border-white/[0.06] dark:bg-[#111]">
      <span className="shrink-0 text-[11.5px] font-bold text-slate-400 dark:text-slate-600">
        Confidence
      </span>
      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
        <div className="h-full w-[92%] rounded-full bg-slate-950 dark:bg-white" />
      </div>
      <span className="shrink-0 text-[12px] font-black text-slate-950 dark:text-white">92%</span>
      <span className="shrink-0 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
        Great match
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// StudentPastQuestionsSolverDetailActions
// ─────────────────────────────────────────────────────────────────────────────

export function StudentPastQuestionsSolverDetailActions({
  onPrevious,
  onNext,
}: {
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={onPrevious}
        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] border border-slate-200/80 bg-white text-[13px] font-bold text-slate-700 shadow-[0_1px_4px_rgba(15,23,42,0.05)] transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-white/[0.12]"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={2.5} />
        Previous
      </button>
      <button
        type="button"
        onClick={onNext}
        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] bg-slate-950 text-[13px] font-bold text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
      >
        Next
        <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// StudentPastQuestionsSolverTheoryDetail
// ─────────────────────────────────────────────────────────────────────────────

export function StudentPastQuestionsSolverTheoryDetail({
  question,
  onBack,
  onNext,
  onPrevious,
}: {
  question: DetectedPastQuestion;
  onBack: () => void;
  onNext: () => void;
  onPrevious: () => void;
}) {
  return (
    <div className="space-y-4 pb-4">
      <StudentPastQuestionsSolverDetailHeader question={question} onBack={onBack} />

      {/* Question card */}
      <div className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <div className="flex items-start justify-between gap-3 px-4 py-4">
          <p className="text-[16px] font-black leading-snug tracking-tight text-slate-950 dark:text-white">
            {question.question}
          </p>
          {question.marks ? (
            <span className="shrink-0 rounded-[8px] border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-black text-slate-600 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-400">
              {question.marks} marks
            </span>
          ) : null}
        </div>
      </div>

      {/* AI answer card */}
      <div className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
          <div className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-slate-100 dark:bg-white/[0.06]">
            <Sparkles className="h-3 w-3 text-slate-600 dark:text-slate-400" strokeWidth={2.2} />
          </div>
          <h2 className="text-[11px] font-black uppercase tracking-[0.09em] text-slate-400 dark:text-slate-600">
            AI Generated Answer
          </h2>
        </div>

        <div className="px-4 py-4">
          <p className="mb-4 text-[13.5px] leading-7 text-slate-600 dark:text-slate-400">
            {question.answer}
          </p>

          {/* Comparison table */}
          <div className="overflow-hidden rounded-[10px] border border-slate-200/80 dark:border-white/[0.06]">
            <div className="grid grid-cols-3 bg-slate-50 text-[10px] font-black uppercase tracking-[0.08em] text-slate-500 dark:bg-white/[0.04] dark:text-slate-500">
              <span className="border-r border-slate-200/80 px-3 py-2.5 dark:border-white/[0.06]">Feature</span>
              <span className="border-r border-slate-200/80 px-3 py-2.5 dark:border-white/[0.06]">Operating System</span>
              <span className="px-3 py-2.5">Application Software</span>
            </div>
            {[
              ["Purpose", "Manages resources", "Performs user tasks"],
              ["Type", "System software", "Application software"],
              ["Examples", "Windows, Linux", "Word, Excel"],
            ].map((row) => (
              <div
                key={row[0]}
                className="grid grid-cols-3 border-t border-slate-200/80 text-[12px] dark:border-white/[0.06]"
              >
                {row.map((cell, index) => (
                  <span
                    key={cell}
                    className={`px-3 py-2.5 ${index < 2 ? "border-r border-slate-200/80 dark:border-white/[0.06]" : ""} ${
                      index === 0
                        ? "font-bold text-slate-700 dark:text-slate-300"
                        : "font-medium text-slate-500 dark:text-slate-500"
                    }`}
                  >
                    {cell}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <StudentPastQuestionsSolverKeyPointsBlock question={question} />
      <StudentPastQuestionsSolverConfidenceBlock />
      <StudentPastQuestionsSolverDetailActions onPrevious={onPrevious} onNext={onNext} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// StudentPastQuestionsSolverObjectiveDetail
// ─────────────────────────────────────────────────────────────────────────────

export function StudentPastQuestionsSolverObjectiveDetail({
  question,
  onBack,
  onNext,
  onPrevious,
}: {
  question: DetectedPastQuestion;
  onBack: () => void;
  onNext: () => void;
  onPrevious: () => void;
}) {
  return (
    <div className="space-y-4 pb-4">
      <StudentPastQuestionsSolverDetailHeader question={question} onBack={onBack} />

      {/* Question + options */}
      <div className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <div className="px-4 pt-4">
          <p className="mb-4 text-[16px] font-black leading-snug tracking-tight text-slate-950 dark:text-white">
            {question.question}
          </p>
        </div>
        <div className="space-y-2 px-4 pb-4">
          {question.options?.map((option) => {
            const isCorrect = option.key === question.correctAnswer;
            return (
              <div
                key={option.key}
                className={`flex items-start gap-3 rounded-[10px] border px-3.5 py-3 transition ${
                  isCorrect
                    ? "border-emerald-200/80 bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/10"
                    : "border-slate-200/80 bg-slate-50 dark:border-white/[0.06] dark:bg-white/[0.03]"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11.5px] font-black ${
                    isCorrect
                      ? "bg-emerald-600 text-white dark:bg-emerald-500"
                      : "border border-slate-200/80 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-slate-400"
                  }`}
                >
                  {option.key}
                </span>
                <p className="pt-0.5 text-[13.5px] leading-6 text-slate-700 dark:text-slate-300">
                  {option.text}
                </p>
                {isCorrect ? (
                  <CheckCircle2
                    className="ml-auto mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    strokeWidth={2}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Correct answer banner */}
      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-emerald-200/80 bg-emerald-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-[15px] w-[15px] text-emerald-600 dark:text-emerald-400" strokeWidth={2} />
          <p className="text-[13px] font-black text-emerald-700 dark:text-emerald-400">
            Correct Answer: {question.correctAnswer}
          </p>
        </div>
        <span className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-500">
          AI selected
        </span>
      </div>

      {/* Explanation card */}
      <div className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
          <h2 className="text-[11px] font-black uppercase tracking-[0.09em] text-slate-400 dark:text-slate-600">
            Explanation
          </h2>
        </div>
        <div className="px-4 py-4">
          <p className="text-[13.5px] leading-7 text-slate-600 dark:text-slate-400">{question.answer}</p>
        </div>
      </div>

      <StudentPastQuestionsSolverKeyPointsBlock question={question} />
      <StudentPastQuestionsSolverConfidenceBlock />
      <StudentPastQuestionsSolverDetailActions onPrevious={onPrevious} onNext={onNext} />
    </div>
  );
}