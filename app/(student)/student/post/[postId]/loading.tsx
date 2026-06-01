function SkeletonBlock({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded-full bg-[var(--student-surface-muted)] ${className}`}
    />
  );
}

function RightRailSkeleton() {
  return (
    <aside className="hidden h-full w-[320px] shrink-0 overflow-y-auto border-l border-[var(--student-border)] px-4 py-4 lg:block xl:w-[360px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="space-y-3">
        {["h-28", "h-40", "h-52", "h-48"].map((height, index) => (
          <section
            key={index}
            className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]"
          >
            <div className="flex items-center gap-2">
              <SkeletonBlock className="h-4 w-4" />
              <SkeletonBlock className="h-3.5 w-28" />
            </div>
            <div className={`mt-4 rounded-xl bg-[var(--student-surface-muted)] ${height}`} />
          </section>
        ))}
      </div>
    </aside>
  );
}

export default function StudentSinglePostLoading() {
  return (
    <div className="min-h-full overflow-x-hidden bg-[var(--student-app-bg)] pb-[5.5rem] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      <div className="md:flex md:min-h-0 md:flex-1 md:overflow-hidden">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[640px] min-w-0 md:h-full md:min-h-0 md:max-w-[1180px] xl:max-w-[1280px]">
          <div className="grid min-h-[100dvh] min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] bg-[var(--student-surface)] md:h-full md:min-h-0 md:border-x md:border-[var(--student-border)]">
            <header className="sticky top-0 z-30 bg-[var(--student-shell)] backdrop-blur-xl md:border-b md:border-[var(--student-border)]">
              <div className="flex h-14 items-center justify-between px-3 sm:px-4">
                <SkeletonBlock className="h-9 w-9" />
                <div className="space-y-1.5">
                  <SkeletonBlock className="mx-auto h-4 w-16" />
                  <SkeletonBlock className="hidden h-2.5 w-20 sm:block" />
                </div>
                <SkeletonBlock className="h-9 w-9" />
              </div>
            </header>

            <main className="min-h-0 md:overflow-y-auto md:[-ms-overflow-style:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden">
              <article className="border-b border-[var(--student-border)] px-4 py-5 sm:px-5">
                <div className="flex gap-3">
                  <SkeletonBlock className="h-11 w-11 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <SkeletonBlock className="h-4 w-44 max-w-full" />
                    <SkeletonBlock className="h-3 w-64 max-w-full" />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <SkeletonBlock className="h-6 w-20" />
                  <SkeletonBlock className="h-6 w-28" />
                  <SkeletonBlock className="h-6 w-16" />
                </div>

                <div className="mt-4 space-y-3">
                  <SkeletonBlock className="h-7 w-4/5" />
                  <SkeletonBlock className="h-4 w-full" />
                  <SkeletonBlock className="h-4 w-3/4" />
                  <div className="h-20 animate-pulse rounded-2xl bg-[var(--student-surface-muted)]" />
                </div>

                <div className="mt-4 flex items-center justify-between border-y border-[var(--student-border)] py-2">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <SkeletonBlock key={index} className="h-7 w-12" />
                  ))}
                </div>
              </article>

              <section className="px-4 py-4 sm:px-5">
                <div className="flex items-center justify-between">
                  <SkeletonBlock className="h-4 w-24" />
                  <SkeletonBlock className="h-4 w-28" />
                </div>
                <div className="mt-5 space-y-5">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="grid grid-cols-[36px_minmax(0,1fr)] gap-3">
                      <SkeletonBlock className="h-9 w-9" />
                      <div className="space-y-2">
                        <SkeletonBlock className="h-3.5 w-40" />
                        <SkeletonBlock className="h-3 w-full" />
                        <SkeletonBlock className="h-3 w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </main>

            <div className="sticky bottom-0 z-30 border-t border-[var(--student-border)] bg-[var(--student-shell)] px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-xl sm:px-5">
              <div className="flex items-center gap-3">
                <SkeletonBlock className="h-9 w-9 shrink-0" />
                <div className="h-12 flex-1 animate-pulse rounded-[22px] bg-[var(--student-surface-muted)]" />
              </div>
            </div>
          </div>

          <RightRailSkeleton />
        </div>
      </div>
    </div>
  );
}
