function FeedSkeletonCard() {
  return (
    <div className="rounded-xl border border-[var(--student-border)] bg-[var(--student-card)] p-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-[var(--student-surface-alt)]" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-3 w-32 rounded bg-[var(--student-surface-alt)]" />
          <div className="h-2.5 w-24 rounded bg-[var(--student-surface-alt)]" />
        </div>
      </div>
      <div className="mt-5 space-y-3">
        <div className="h-4 w-3/4 rounded bg-[var(--student-surface-alt)]" />
        <div className="h-3 w-full rounded bg-[var(--student-surface-alt)]" />
        <div className="h-3 w-5/6 rounded bg-[var(--student-surface-alt)]" />
      </div>
      <div className="mt-5 h-24 rounded-lg bg-[var(--student-surface-alt)]" />
    </div>
  );
}

export default function Loading() {
  return (
    <div className="bg-[var(--student-app-bg)] pb-[7rem] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      <div className="mx-auto flex w-full max-w-6xl gap-5 px-4 pt-16 md:h-full md:px-6 md:pt-6">
        <main className="min-w-0 flex-1 space-y-4">
          <div className="h-11 rounded-xl bg-[var(--student-surface-alt)]" />
          <FeedSkeletonCard />
          <FeedSkeletonCard />
          <FeedSkeletonCard />
        </main>
        <aside className="hidden w-80 shrink-0 space-y-4 lg:block">
          <div className="h-40 rounded-xl border border-[var(--student-border)] bg-[var(--student-card)]" />
          <div className="h-56 rounded-xl border border-[var(--student-border)] bg-[var(--student-card)]" />
        </aside>
      </div>
    </div>
  );
}
