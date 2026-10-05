export default function LoadingProfileEditor() {
  return (
    <div
      role="status"
      aria-label="Loading profile editor"
      className="mx-auto max-w-xl animate-pulse space-y-4"
    >
      <div className="h-20 rounded-xl bg-[var(--student-surface-alt)]" />
      <div className="h-48 rounded-2xl bg-[var(--student-surface-alt)]" />
      <div className="h-48 rounded-2xl bg-[var(--student-surface-alt)]" />
      <span className="sr-only">Loading profile editor…</span>
    </div>
  );
}
