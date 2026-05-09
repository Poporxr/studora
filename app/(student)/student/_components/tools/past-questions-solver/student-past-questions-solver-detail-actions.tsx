import { ChevronLeft, ChevronRight } from "lucide-react";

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
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[14px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-semibold text-slate-700 transition hover:border-slate-300"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={2.5} />
        Previous
      </button>
      <button
        type="button"
        onClick={onNext}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-3 text-[13px] font-semibold text-white shadow-[0_6px_16px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
      >
        Next
        <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
