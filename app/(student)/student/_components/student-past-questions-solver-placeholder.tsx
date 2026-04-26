import { ClipboardCheck } from "lucide-react";

export function StudentPastQuestionsSolverPlaceholder() {
  return (
    <div className="flex gap-4">
      <div className="min-w-0 flex-1">
        {/* Icon */}
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[12px] border border-indigo-100 bg-indigo-50">
          <ClipboardCheck className="h-[18px] w-[18px] text-indigo-600" strokeWidth={2.1} />
        </div>

        <h3 className="mb-1.5 text-[14px] font-bold text-slate-900">
          Your solution will appear here
        </h3>
        <p className="text-[12.5px] leading-relaxed text-slate-500">
          The solver will break the past question into method, working steps,
          final answer, and revision notes.
        </p>
      </div>

      {/* Placeholder lines */}
      <div className="flex h-[88px] w-[104px] shrink-0 flex-col justify-center gap-1.5 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-3">
        {[92, 74, 86, 62, 78].map((w, i) => (
          <div
            key={i}
            className="h-1.5 rounded-full bg-slate-200"
            style={{ width: `${w}%` }}
          />
        ))}
      </div>
    </div>
  );
}