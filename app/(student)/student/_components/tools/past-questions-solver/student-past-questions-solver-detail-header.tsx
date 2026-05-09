import { ArrowLeft } from "lucide-react";

import type { DetectedPastQuestion } from "./student-past-questions-solver-data";
import { StudentPastQuestionsSolverQuestionTypeBadge } from "./student-past-questions-solver-question-type-badge";

export function StudentPastQuestionsSolverDetailHeader({
  question,
  onBack,
}: {
  question: DetectedPastQuestion;
  onBack: () => void;
}) {
  return (
    <header className="flex items-center gap-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={2} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <StudentPastQuestionsSolverQuestionTypeBadge type={question.type} />
          <h1 className="text-[17px] font-bold tracking-tight text-slate-950">
            Question {question.number}
          </h1>
        </div>
        <p className="mt-0.5 text-[12px] text-slate-400">
          {question.type === "objective" ? "Objective question" : "Theory question"}
        </p>
      </div>
    </header>
  );
}
