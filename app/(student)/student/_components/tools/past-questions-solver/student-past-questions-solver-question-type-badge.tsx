import type { DetectedPastQuestion } from "./student-past-questions-solver-data";

export function StudentPastQuestionsSolverQuestionTypeBadge({
  type,
}: {
  type: DetectedPastQuestion["type"];
}) {
  return (
    <span
      className={`inline-flex h-7 min-w-[42px] items-center justify-center rounded-[7px] text-[10px] font-bold uppercase tracking-[0.08em] ${
        type === "objective"
          ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]"
          : "bg-violet-50 text-violet-600 ring-1 ring-violet-200"
      }`}
    >
      {type === "objective" ? "OBJ" : "THY"}
    </span>
  );
}
