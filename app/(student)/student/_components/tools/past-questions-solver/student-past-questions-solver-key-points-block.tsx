import { Sparkles } from "lucide-react";

import type { DetectedPastQuestion } from "./student-past-questions-solver-data";

export function StudentPastQuestionsSolverKeyPointsBlock({
  question,
}: {
  question: DetectedPastQuestion;
}) {
  return (
    <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
      <div className="mb-3.5 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
        <h2 className="text-[14px] font-bold text-slate-900">Key Points</h2>
      </div>
      <ul className="space-y-2">
        {question.keyPoints.map((point) => (
          <li key={point} className="flex items-start gap-2.5">
            <span className="mt-1.5 h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--student-accent-soft)]0" />
            <span className="text-[13px] leading-[1.65] text-slate-600">
              {point}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
