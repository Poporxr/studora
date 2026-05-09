"use client";

import { CheckCircle2 } from "lucide-react";

import type { DetectedPastQuestion } from "./student-past-questions-solver-data";
import { StudentPastQuestionsSolverConfidenceBlock } from "./student-past-questions-solver-confidence-block";
import { StudentPastQuestionsSolverDetailActions } from "./student-past-questions-solver-detail-actions";
import { StudentPastQuestionsSolverDetailHeader } from "./student-past-questions-solver-detail-header";
import { StudentPastQuestionsSolverKeyPointsBlock } from "./student-past-questions-solver-key-points-block";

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

      <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        <p className="mb-5 text-[18px] font-semibold leading-snug tracking-tight text-slate-950">
          {question.question}
        </p>
        <div className="space-y-2.5">
          {question.options?.map((option) => {
            const isCorrect = option.key === question.correctAnswer;

            return (
              <div
                key={option.key}
                className={`flex items-start gap-3 rounded-[12px] border px-3.5 py-3 transition ${
                  isCorrect
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-[#e2e8f0] bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[12px] font-bold ${
                    isCorrect
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-slate-300 text-slate-600"
                  }`}
                >
                  {option.key}
                </span>
                <p className="pt-0.5 text-[14px] leading-6 text-slate-700">
                  {option.text}
                </p>
                {isCorrect ? (
                  <CheckCircle2
                    className="ml-auto mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                    strokeWidth={2}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-[14px] border border-emerald-200 bg-emerald-50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" strokeWidth={2} />
          <p className="text-[14px] font-bold text-emerald-700">
            Correct Answer: {question.correctAnswer}
          </p>
        </div>
        <span className="text-[11px] text-emerald-600">AI selected</span>
      </div>

      <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        <h2 className="mb-3 text-[14px] font-bold text-[var(--student-accent)]">
          Explanation
        </h2>
        <p className="text-[14px] leading-7 text-slate-600">{question.answer}</p>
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
