import { Lock } from "lucide-react";

export function StudentAiSummarizerProBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-indigo-700 ring-1 ring-indigo-100">
      <Lock className="h-3 w-3" strokeWidth={2.3} />
      Pro Tool
    </span>
  );
}
