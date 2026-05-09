"use client";

import { Sparkles } from "lucide-react";

import type { DetectedPastQuestion } from "./student-past-questions-solver-data";
import { StudentPastQuestionsSolverConfidenceBlock } from "./student-past-questions-solver-confidence-block";
import { StudentPastQuestionsSolverDetailActions } from "./student-past-questions-solver-detail-actions";
import { StudentPastQuestionsSolverDetailHeader } from "./student-past-questions-solver-detail-header";
import { StudentPastQuestionsSolverKeyPointsBlock } from "./student-past-questions-solver-key-points-block";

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

      <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-[18px] font-semibold leading-snug tracking-tight text-slate-950">
            {question.question}
          </p>
          {question.marks ? (
            <span className="shrink-0 rounded-[8px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--student-accent)]">
              {question.marks} marks
            </span>
          ) : null}
        </div>
      </div>

      <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        <div className="mb-3.5 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--student-accent)]" strokeWidth={2} />
          </div>
          <h2 className="text-[14px] font-bold text-slate-900">
            AI Generated Answer
          </h2>
        </div>
        <p className="mb-5 text-[14px] leading-7 text-slate-600">
          {question.answer}
        </p>

        <div className="overflow-hidden rounded-[12px] border border-[#e2e8f0]">
          <div className="grid grid-cols-3 bg-[var(--student-accent-soft)] text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--student-accent)]">
            <span className="border-r border-[#e2e8f0] px-3 py-2.5">
              Feature
            </span>
            <span className="border-r border-[#e2e8f0] px-3 py-2.5">
              Operating System
            </span>
            <span className="px-3 py-2.5">Application Software</span>
          </div>
          {[
            ["Purpose", "Manages resources", "Performs user tasks"],
            ["Type", "System software", "Application software"],
            ["Examples", "Windows, Linux", "Word, Excel"],
          ].map((row) => (
            <div
              key={row[0]}
              className="grid grid-cols-3 border-t border-[#e2e8f0] text-[12px] text-slate-500"
            >
              {row.map((cell, index) => (
                <span
                  key={cell}
                  className={`px-3 py-2.5 ${
                    index < 2 ? "border-r border-[#e2e8f0]" : ""
                  } ${index === 0 ? "font-medium text-slate-700" : ""}`}
                >
                  {cell}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <StudentPastQuestionsSolverKeyPointsBlock question={question} />
      <StudentPastQuestionsSolverConfidenceBlock />
      <StudentPastQuestionsSolverDetailActions
        onPrevious={onPrevious}
        onNext={onNext}
      />
    </div>
  );
}
