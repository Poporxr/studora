export function StudentCourseResourceThumb() {
  return (
    <div className="flex h-[60px] w-[52px] shrink-0 flex-col overflow-hidden rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)]">
      <div className="flex flex-1 flex-col items-center justify-center gap-1 p-2">
        <div className="h-[2px] w-7 rounded-full bg-[var(--student-text-soft)]" />
        <div className="h-[2px] w-5 rounded-full bg-[var(--student-text-soft)]" />
        <div className="h-[2px] w-4 rounded-full bg-[var(--student-text-soft)]" />
      </div>
      <div className="bg-[var(--student-text)] px-1.5 py-[3px] text-center text-[8px] font-medium uppercase tracking-[0.08em] text-white">
        Notes
      </div>
    </div>
  );
}
