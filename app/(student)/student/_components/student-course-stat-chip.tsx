export function StudentCourseStatChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-neutral-100 bg-white px-3 py-1.5 text-[11px] shadow-sm dark:border-white/8 dark:bg-white/6">
      <span className="font-semibold text-neutral-800 dark:text-neutral-100">
        {value}
      </span>
      <span className="text-neutral-400 dark:text-neutral-500">{label}</span>
    </div>
  );
}
