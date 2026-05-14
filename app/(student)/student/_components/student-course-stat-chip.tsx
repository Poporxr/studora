export function StudentCourseStatChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-[var(--student-surface-alt)] px-3.5 py-1.5 text-[12px] ring-1 ring-black/5 dark:ring-white/8">
      <span className="font-semibold text-[var(--student-text)]">{value}</span>
      <span className="text-[var(--student-text-muted)]">{label}</span>
    </div>
  );
}
