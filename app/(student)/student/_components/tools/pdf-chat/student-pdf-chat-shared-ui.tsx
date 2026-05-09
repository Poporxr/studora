import { Lock } from "lucide-react";

export function ProBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--student-accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
      <Lock className="h-2.5 w-2.5" strokeWidth={2.5} />
      Pro Tool
    </span>
  );
}

export function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(29,155,240,0.3)]">
      {n}
    </span>
  );
}
