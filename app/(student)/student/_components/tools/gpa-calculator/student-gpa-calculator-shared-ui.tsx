export function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(29,155,240,0.3)]">
      {n}
    </span>
  );
}

export function FreeBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-emerald-600 ring-1 ring-emerald-200">
      Free Tool
    </span>
  );
}
