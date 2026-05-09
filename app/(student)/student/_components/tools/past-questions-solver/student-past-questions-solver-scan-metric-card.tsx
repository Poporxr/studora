import type { LucideIcon } from "lucide-react";

export function StudentPastQuestionsSolverScanMetricCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-[16px] border border-[#e2e8f0] bg-white px-4 py-3.5 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
      <div className="mb-3 flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          {label}
        </p>
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
          <Icon className="h-[14px] w-[14px] text-[var(--student-accent)]" strokeWidth={2.1} />
        </div>
      </div>
      <p className="mb-1.5 text-[28px] font-bold leading-none tracking-tight text-slate-900">
        {value}
      </p>
      <p className="text-[12px] text-slate-400">questions found</p>
    </div>
  );
}
