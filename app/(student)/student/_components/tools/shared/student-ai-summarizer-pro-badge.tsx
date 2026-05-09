import { Lock } from "lucide-react";

export function StudentAiSummarizerProBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--student-accent-soft)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)] dark:text-[var(--student-accent)]">
      <Lock className="h-3 w-3" strokeWidth={2.4} />
      Pro Tool
    </span>
  );
}
