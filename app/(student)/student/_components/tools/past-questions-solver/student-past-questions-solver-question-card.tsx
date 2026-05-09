import { ChevronRight } from "lucide-react";

import type { DetectedPastQuestion } from "./student-past-questions-solver-data";
import { StudentPastQuestionsSolverQuestionTypeBadge } from "./student-past-questions-solver-question-type-badge";

export function StudentPastQuestionsSolverQuestionCard({
  question,
  onOpen,
}: {
  question: DetectedPastQuestion;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-white px-4 py-3.5 text-left shadow-[0_4px_12px_rgba(15,23,42,0.04)] transition hover:border-[var(--student-accent-border)] hover:shadow-[0_6px_18px_rgba(29,155,240,0.08)]"
    >
      <StudentPastQuestionsSolverQuestionTypeBadge type={question.type} />

      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center gap-2">
          <h3 className="text-[13px] font-semibold text-slate-900">
            Question {question.number}
          </h3>
          {question.correctAnswer ? (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              {question.correctAnswer}
            </span>
          ) : null}
        </div>
        <p className="line-clamp-1 text-[12px] leading-5 text-slate-500">
          {question.question}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-400">
          {question.type === "objective"
            ? `Options: ${question.options?.map((option) => option.key).join(", ")}`
            : `${question.marks ?? 0} marks`}
        </p>
      </div>

      <ChevronRight
        className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-[var(--student-accent)]"
        strokeWidth={2.5}
      />
    </button>
  );
}
