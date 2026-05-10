export default function StudentSinglePostLoading() {
  return (
    <div className="min-h-[100dvh] bg-[var(--student-app-bg)]">
      <div className="sticky top-0 z-30 bg-[var(--student-shell)] md:border-b md:border-[var(--student-border)]">
        <div className="mx-auto flex h-14 max-w-[680px] items-center justify-between px-4 sm:px-6 md:px-0">
          <div className="h-9 w-9 rounded-full bg-[var(--student-surface-muted)]" />
          <div className="h-4 w-16 rounded-full bg-[var(--student-surface-muted)]" />
          <div className="h-9 w-9 rounded-full bg-[var(--student-surface-muted)]" />
        </div>
      </div>
      <main className="mx-auto max-w-[680px] px-4 py-5 sm:px-6 md:px-0">
        <div className="flex gap-3">
          <div className="h-11 w-11 rounded-full bg-[var(--student-surface-muted)]" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-4 w-40 rounded-full bg-[var(--student-surface-muted)]" />
            <div className="h-3 w-56 rounded-full bg-[var(--student-surface-muted)]" />
          </div>
        </div>
        <div className="mt-5 space-y-3">
          <div className="h-7 w-4/5 rounded-full bg-[var(--student-surface-muted)]" />
          <div className="h-4 w-full rounded-full bg-[var(--student-surface-muted)]" />
          <div className="h-4 w-3/4 rounded-full bg-[var(--student-surface-muted)]" />
          <div className="h-20 rounded-2xl bg-[var(--student-surface-muted)]" />
        </div>
      </main>
    </div>
  );
}
