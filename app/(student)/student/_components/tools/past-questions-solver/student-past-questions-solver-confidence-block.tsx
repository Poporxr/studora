export function StudentPastQuestionsSolverConfidenceBlock() {
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3">
      <span className="shrink-0 text-[12px] font-medium text-slate-500">
        Confidence
      </span>
      <div className="h-1.5 min-w-0 flex-1 rounded-full bg-slate-200">
        <div className="h-full w-[92%] rounded-full bg-[var(--student-accent-soft)]0" />
      </div>
      <span className="shrink-0 text-[12px] font-bold text-[var(--student-accent)]">92%</span>
      <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">
        Great match
      </span>
    </div>
  );
}
