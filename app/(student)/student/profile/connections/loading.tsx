export default function ConnectionsLoading() {
  return (
    <div
      role="status"
      aria-label="Loading connections"
      className="mx-auto max-w-[680px] animate-pulse px-4 py-5"
    >
      <div className="mb-5 h-5 w-36 rounded bg-[var(--student-surface-alt)]" />
      <div className="mb-4 grid grid-cols-2 gap-4 border-b border-[var(--student-border)] pb-4">
        <div className="h-4 rounded bg-[var(--student-surface-alt)]" />
        <div className="h-4 rounded bg-[var(--student-surface-alt)]" />
      </div>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 py-3">
          <div className="h-10 w-10 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/3 rounded bg-[var(--student-surface-alt)]" />
            <div className="h-2.5 w-1/3 rounded bg-[var(--student-surface-alt)]" />
          </div>
          <div className="h-8 w-20 rounded-full bg-[var(--student-surface-alt)]" />
        </div>
      ))}
    </div>
  );
}
