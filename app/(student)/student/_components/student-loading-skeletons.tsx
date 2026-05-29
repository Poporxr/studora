function SkeletonBlock({
  className,
}: {
  className: string;
}) {
  return (
    <div
      className={`animate-pulse rounded-[18px] bg-[var(--student-surface-muted)] ${className}`}
    />
  );
}

function StudentFloatingHeaderSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4">
      <SkeletonBlock className="h-10 w-10 rounded-full" />
      <div className="flex gap-2">
        <SkeletonBlock className="h-10 w-10 rounded-full" />
        <SkeletonBlock className="h-10 w-10 rounded-full" />
      </div>
    </div>
  );
}

function StudentMobileIntroSkeleton() {
  return (
    <section className="space-y-5 pt-1 md:hidden">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <SkeletonBlock className="h-10 w-36 rounded-[16px]" />
          <SkeletonBlock className="h-4 w-48 rounded-full" />
        </div>
        <div className="flex items-center gap-2.5">
          <SkeletonBlock className="h-10 w-10 rounded-full" />
          <SkeletonBlock className="h-11 w-11 rounded-full" />
        </div>
      </div>

      <SkeletonBlock className="h-[58px] w-full rounded-[18px]" />
    </section>
  );
}

function StudentSectionHeadingSkeleton() {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <SkeletonBlock className="h-5 w-32 rounded-full" />
      <SkeletonBlock className="h-4 w-20 rounded-full" />
    </div>
  );
}

function StudentQuickCardSkeleton() {
  return (
    <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
      <div className="flex items-start justify-between gap-3">
        <SkeletonBlock className="h-11 w-11 rounded-[14px]" />
        <SkeletonBlock className="h-8 w-8 rounded-full" />
      </div>
      <div className="mt-4 space-y-2">
        <SkeletonBlock className="h-4 w-20 rounded-full" />
        <SkeletonBlock className="h-3 w-24 rounded-full" />
      </div>
    </div>
  );
}

function StudentListCardSkeleton() {
  return (
    <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <SkeletonBlock className="h-5 w-24 rounded-full" />
          <SkeletonBlock className="h-5 w-3/4 rounded-full" />
          <SkeletonBlock className="h-4 w-full rounded-full" />
          <SkeletonBlock className="h-4 w-2/3 rounded-full" />
        </div>
        <SkeletonBlock className="h-5 w-16 rounded-full" />
      </div>
    </div>
  );
}

function StudentFilterPillsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="flex gap-2.5 overflow-hidden pb-1">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonBlock
          key={index}
          className="h-11 w-24 shrink-0 rounded-full"
        />
      ))}
    </div>
  );
}

function StudentToolHeroSkeleton() {
  return (
    <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <SkeletonBlock className="h-[72px] w-[72px] rounded-[20px]" />
          <div className="min-w-0 space-y-3">
            <SkeletonBlock className="h-6 w-20 rounded-full" />
            <SkeletonBlock className="h-7 w-48 rounded-full" />
            <SkeletonBlock className="h-4 w-64 max-w-full rounded-full" />
          </div>
        </div>
        <SkeletonBlock className="h-10 w-28 rounded-full" />
      </div>
    </div>
  );
}

function StudentToolStepSkeleton({
  content,
}: {
  content: React.ReactNode;
}) {
  return (
    <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
      <div className="mb-4 flex items-center gap-2.5">
        <SkeletonBlock className="h-6 w-6 rounded-full" />
        <SkeletonBlock className="h-5 w-36 rounded-full" />
      </div>
      {content}
    </section>
  );
}

export function StudentGenericPageSkeleton() {
  return (
    <div className="space-y-7 pb-4 sm:space-y-8">
      <StudentMobileIntroSkeleton />
      <section>
        <StudentSectionHeadingSkeleton />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <StudentQuickCardSkeleton key={index} />
          ))}
        </div>
      </section>
      <section className="space-y-4">
        <SkeletonBlock className="h-6 w-32 rounded-full" />
        <StudentFilterPillsSkeleton />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <StudentListCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}

function StudentDashboardRightRailSkeleton() {
  return (
    <aside className="hidden h-full w-[320px] shrink-0 overflow-hidden border-l border-[var(--student-border)] px-4 py-4 lg:block xl:w-[360px]">
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, sectionIndex) => (
          <section
            key={sectionIndex}
            className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]"
          >
            <div className="mb-3 flex items-center gap-2">
              <SkeletonBlock className="h-4 w-4 rounded-full" />
              <SkeletonBlock className="h-4 w-32 rounded-full" />
            </div>
            <div className="space-y-3">
              {Array.from({ length: sectionIndex === 2 ? 4 : 3 }).map((_, index) => (
                <div key={index} className="flex items-center gap-2.5">
                  <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <SkeletonBlock className="h-3.5 w-28 rounded-full" />
                    <SkeletonBlock className="h-3 w-36 rounded-full" />
                  </div>
                  <SkeletonBlock className="h-6 w-12 shrink-0 rounded-full" />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}

export function StudentDashboardSkeleton() {
  return (
    <div className="-mx-4 -mt-4 min-h-[calc(100dvh-7rem)] bg-[var(--student-app-bg)] pb-[7rem] sm:-mx-5 md:mx-0 md:mt-0 md:flex md:h-full md:min-h-0 md:flex-col md:overflow-hidden md:pb-0">
      <header className="fixed inset-x-0 top-0 z-40 bg-[var(--student-shell)] backdrop-blur-xl md:sticky md:inset-auto md:border-b md:border-[var(--student-border)]">
        <div className="flex h-12 items-center justify-between gap-3 px-4 md:hidden">
          <SkeletonBlock className="h-9 w-9 rounded-full" />
          <SkeletonBlock className="h-8 w-32 rounded-[12px]" />
          <SkeletonBlock className="h-9 w-9 rounded-full" />
        </div>

        <nav className="grid h-10 grid-cols-2 items-stretch px-2 md:hidden">
          <div className="flex items-center justify-center">
            <SkeletonBlock className="h-4 w-20 rounded-full" />
          </div>
          <div className="flex items-center justify-center">
            <SkeletonBlock className="h-4 w-24 rounded-full" />
          </div>
        </nav>
      </header>

      <main className="pt-[88px] md:flex md:min-h-0 md:flex-1 md:overflow-hidden md:pt-0">
        <div className="md:mx-auto md:flex md:h-full md:w-full md:max-w-[1180px] xl:max-w-[1280px]">
          <section className="min-w-0 flex-1 md:h-full md:overflow-hidden md:border-x md:border-[var(--student-border)]">
            <nav className="sticky top-0 z-30 hidden h-16 grid-cols-2 border-b border-[var(--student-border)] bg-[var(--student-shell-strong)] backdrop-blur-xl md:grid">
              <div className="flex items-center justify-center">
                <SkeletonBlock className="h-5 w-24 rounded-full" />
              </div>
              <div className="flex items-center justify-center">
                <SkeletonBlock className="h-5 w-28 rounded-full" />
              </div>
            </nav>

            <div className="hidden border-b border-[var(--student-border)] px-5 py-4 md:block">
              <div className="flex gap-4">
                <SkeletonBlock className="h-11 w-11 rounded-full" />
                <div className="min-w-0 flex-1 rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-3">
                  <SkeletonBlock className="h-5 w-72 max-w-full rounded-full" />
                  <div className="mt-5 flex items-center justify-between gap-3">
                    <div className="flex gap-1.5">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <SkeletonBlock key={index} className="h-8 w-8 rounded-full" />
                      ))}
                    </div>
                    <SkeletonBlock className="h-9 w-20 rounded-full" />
                  </div>
                </div>
              </div>
            </div>

            {Array.from({ length: 4 }).map((_, index) => (
              <StudentPublicProfilePostSkeleton key={index} />
            ))}
          </section>

          <StudentDashboardRightRailSkeleton />
        </div>
      </main>
    </div>
  );
}

function StudentPublicProfilePostSkeleton() {
  return (
    <article className="border-b border-[var(--student-border)] px-4 py-4 sm:px-6">
      <div className="flex gap-3 sm:gap-4">
        <SkeletonBlock className="h-10 w-10 shrink-0 rounded-2xl sm:h-11 sm:w-11 sm:rounded-[14px]" />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <SkeletonBlock className="h-4 w-32 rounded-full" />
                <SkeletonBlock className="h-4 w-16 rounded-full" />
                <SkeletonBlock className="h-4 w-10 rounded-full" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <SkeletonBlock className="h-5 w-20 rounded-md" />
                <SkeletonBlock className="h-5 w-24 rounded-md" />
              </div>
            </div>
            <SkeletonBlock className="h-7 w-7 rounded-full" />
          </div>

          <div className="mt-3 space-y-2">
            <SkeletonBlock className="h-5 w-4/5 rounded-full" />
            <SkeletonBlock className="h-4 w-full rounded-full" />
            <SkeletonBlock className="h-4 w-2/3 rounded-full" />
          </div>

          <div className="mt-3 flex overflow-hidden rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface-alt)]">
            <div className="flex w-14 shrink-0 items-center justify-center border-r border-[var(--student-border)] bg-[var(--student-surface)] py-4">
              <SkeletonBlock className="h-9 w-7 rounded-[6px]" />
            </div>
            <div className="min-w-0 flex-1 space-y-2 px-4 py-3">
              <SkeletonBlock className="h-4 w-2/3 rounded-full" />
              <SkeletonBlock className="h-3 w-full rounded-full" />
              <SkeletonBlock className="h-3 w-4/5 rounded-full" />
            </div>
            <div className="hidden w-24 shrink-0 flex-col items-end justify-center gap-2 border-l border-[var(--student-border)] px-4 py-3 sm:flex">
              <SkeletonBlock className="h-3 w-12 rounded-full" />
              <SkeletonBlock className="h-3 w-14 rounded-full" />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1">
            <SkeletonBlock className="h-6 w-14 rounded-full" />
            <SkeletonBlock className="h-6 w-14 rounded-full" />
            <SkeletonBlock className="h-6 w-14 rounded-full" />
            <SkeletonBlock className="h-6 w-14 rounded-full" />
            <div className="flex-1" />
            <SkeletonBlock className="h-6 w-8 rounded-full" />
            <SkeletonBlock className="h-6 w-8 rounded-full" />
          </div>
        </div>
      </div>
    </article>
  );
}

function StudentPublicProfileRailSkeleton() {
  return (
    <aside className="hidden h-full w-[300px] shrink-0 overflow-hidden border-l border-[var(--student-border)] px-4 py-5 lg:block xl:w-[340px]">
      <div className="space-y-3">
        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <SkeletonBlock className="mb-3 h-4 w-32 rounded-full" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col items-center gap-2 rounded-lg bg-[var(--student-surface-alt)] px-2 py-3"
              >
                <SkeletonBlock className="h-4 w-4 rounded-full" />
                <SkeletonBlock className="h-5 w-8 rounded-full" />
                <SkeletonBlock className="h-3 w-12 rounded-full" />
              </div>
            ))}
          </div>
        </section>

        {Array.from({ length: 4 }).map((_, sectionIndex) => (
          <section
            key={sectionIndex}
            className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]"
          >
            <SkeletonBlock className="mb-3 h-4 w-36 rounded-full" />
            <div className="space-y-3">
              {Array.from({ length: sectionIndex === 3 ? 2 : 3 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <SkeletonBlock className="h-3.5 w-28 rounded-full" />
                    <SkeletonBlock className="h-3 w-36 rounded-full" />
                  </div>
                  {sectionIndex === 2 ? (
                    <SkeletonBlock className="h-6 w-12 shrink-0 rounded-full" />
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}

export function StudentPublicProfileSkeleton() {
  return (
    <div className="min-h-[100dvh] bg-[var(--student-app-bg)] md:h-full md:min-h-0 md:overflow-hidden">
      <header className="sticky top-0 z-40 bg-[var(--student-shell)] backdrop-blur-xl md:border-b md:border-[var(--student-border)]">
        <div className="mx-auto flex h-14 w-full max-w-[1180px] items-center gap-3 px-3 sm:px-4 xl:max-w-[1280px]">
          <SkeletonBlock className="h-9 w-9 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <SkeletonBlock className="h-4 w-36 rounded-full" />
            <SkeletonBlock className="h-3 w-20 rounded-full" />
          </div>
          <SkeletonBlock className="h-9 w-9 rounded-full" />
        </div>
      </header>

      <div className="mx-auto h-full min-h-0 w-full max-w-[1180px] xl:max-w-[1280px]">
        <div className="bg-[var(--student-app-bg)] md:flex md:h-full md:min-h-0 md:overflow-hidden">
          <div className="min-w-0 flex-1 md:h-full md:min-h-0 md:overflow-hidden">
            <section className="mx-auto w-full max-w-[760px]">
              <SkeletonBlock className="h-[132px] w-full rounded-none sm:h-[164px]" />

              <div className="relative px-4 pb-4 sm:px-6">
                <div className="relative -mt-[46px] mb-3 flex items-end justify-between">
                  <SkeletonBlock className="h-[92px] w-[92px] rounded-full border-4 border-[var(--student-app-bg)]" />
                  <div className="mb-1 flex items-center gap-2">
                    <SkeletonBlock className="h-9 w-9 rounded-full" />
                    <SkeletonBlock className="h-9 w-28 rounded-full" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <SkeletonBlock className="h-6 w-44 rounded-full" />
                    <SkeletonBlock className="h-5 w-5 rounded-full" />
                  </div>
                  <SkeletonBlock className="h-4 w-28 rounded-full" />
                  <SkeletonBlock className="h-4 w-72 max-w-full rounded-full" />
                  <SkeletonBlock className="h-4 w-full max-w-[520px] rounded-full" />
                  <div className="flex flex-wrap gap-4 pt-1">
                    <SkeletonBlock className="h-4 w-20 rounded-full" />
                    <SkeletonBlock className="h-4 w-24 rounded-full" />
                    <SkeletonBlock className="h-4 w-16 rounded-full" />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <SkeletonBlock className="h-6 w-36 rounded-full" />
                    <SkeletonBlock className="h-6 w-32 rounded-full" />
                  </div>
                </div>
              </div>
            </section>

            <nav className="sticky top-14 z-30 grid grid-cols-3 bg-[var(--student-shell)] backdrop-blur-xl transition-[top] duration-300 ease-out md:border-b md:border-[var(--student-border)]">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex justify-center py-3.5">
                  <SkeletonBlock className="h-5 w-20 rounded-full" />
                </div>
              ))}
            </nav>

            <div className="mx-auto w-full max-w-[760px]">
              {Array.from({ length: 3 }).map((_, index) => (
                <StudentPublicProfilePostSkeleton key={index} />
              ))}
            </div>
          </div>

          <StudentPublicProfileRailSkeleton />
        </div>
      </div>
    </div>
  );
}

function StudentSettingsRowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-4">
      <SkeletonBlock className="h-10 w-10 shrink-0 rounded-[14px]" />
      <div className="min-w-0 flex-1 space-y-2">
        <SkeletonBlock className="h-4 w-32 rounded-full" />
        <SkeletonBlock className="h-3 w-48 max-w-full rounded-full" />
      </div>
      <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
    </div>
  );
}

export function StudentSettingsSkeleton() {
  return (
    <div className="space-y-7 pb-4 sm:space-y-8">
      <section className="space-y-2">
        <SkeletonBlock className="h-6 w-20 rounded-[6px]" />
        <SkeletonBlock className="h-8 w-36 rounded-full" />
        <SkeletonBlock className="h-4 w-full max-w-[420px] rounded-full" />
      </section>

      <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-5 py-5 shadow-[var(--student-shadow)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-3">
            <SkeletonBlock className="h-6 w-44 rounded-full" />
            <SkeletonBlock className="h-4 w-full max-w-[440px] rounded-full" />
          </div>
          <SkeletonBlock className="h-11 w-24 shrink-0 rounded-full" />
        </div>
      </section>

      {["Account", "Appearance", "Study"].map((section, index) => (
        <section key={section} className="space-y-3.5">
          <SkeletonBlock className="h-6 w-28 rounded-full" />
          <div className="divide-y divide-[var(--student-border)] overflow-hidden rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">
            {Array.from({ length: index === 1 ? 1 : 3 }).map((_, rowIndex) => (
              <StudentSettingsRowSkeleton key={rowIndex} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function StudentCoursesSkeleton() {
  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      <StudentMobileIntroSkeleton />

      <section className="space-y-4">
        <StudentSectionHeadingSkeleton />
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {Array.from({ length: 2 }).map((_, index) => (
            <StudentListCardSkeleton key={index} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <SkeletonBlock className="h-6 w-40 rounded-full" />
        <StudentFilterPillsSkeleton count={5} />
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {Array.from({ length: 4 }).map((_, index) => (
            <StudentListCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function StudentToolsSkeleton() {
  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      <StudentMobileIntroSkeleton />

      <section className="space-y-4">
        <StudentSectionHeadingSkeleton />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <StudentQuickCardSkeleton key={index} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <SkeletonBlock className="h-6 w-28 rounded-full" />
        <StudentFilterPillsSkeleton count={5} />
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <StudentQuickCardSkeleton key={index} />
          ))}
        </div>
      </section>
      <SkeletonBlock className="h-36 w-full rounded-[24px]" />
    </div>
  );
}

function StudentResourceLibraryHeaderSkeleton({
  compactStats = false,
}: {
  compactStats?: boolean;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <SkeletonBlock className="h-9 w-40 rounded-[14px]" />
        <div className="flex gap-2.5 md:hidden">
          <SkeletonBlock className="h-10 w-10 rounded-full" />
          <SkeletonBlock className="h-10 w-10 rounded-full" />
        </div>
      </div>
      <div className="space-y-3">
        <div className="space-y-2">
          <SkeletonBlock className="h-4 w-full max-w-[520px] rounded-full" />
          <SkeletonBlock className="h-4 w-3/4 max-w-[420px] rounded-full" />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: compactStats ? 2 : 3 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-9 w-24 rounded-full" />
          ))}
        </div>
        <SkeletonBlock className="h-11 w-full rounded-[16px]" />
      </div>
    </section>
  );
}

function StudentSavedResourceCardSkeleton() {
  return (
    <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
      <div className="flex items-start gap-3">
        <SkeletonBlock className="h-12 w-12 shrink-0 rounded-[14px]" />
        <div className="min-w-0 flex-1 space-y-2">
          <SkeletonBlock className="h-4 w-24 rounded-full" />
          <SkeletonBlock className="h-5 w-4/5 rounded-full" />
          <SkeletonBlock className="h-3.5 w-full rounded-full" />
          <SkeletonBlock className="h-3.5 w-2/3 rounded-full" />
          <div className="flex flex-wrap gap-2 pt-1">
            <SkeletonBlock className="h-6 w-20 rounded-full" />
            <SkeletonBlock className="h-6 w-24 rounded-full" />
          </div>
        </div>
        <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
      </div>
    </div>
  );
}

export function StudentClippedSkeleton() {
  return (
    <div className="space-y-5 pb-8 pt-0 md:-mt-1">
      <StudentResourceLibraryHeaderSkeleton />
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-8 w-24 rounded-[8px]" />
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          <SkeletonBlock className="h-4 w-36 rounded-full" />
          <SkeletonBlock className="h-8 w-32 rounded-[8px]" />
        </div>
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, index) => (
            <StudentSavedResourceCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function StudentDownloadsPageSkeleton() {
  return (
    <div className="space-y-5 pb-8 pt-0 md:-mt-1">
      <StudentResourceLibraryHeaderSkeleton />
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-8 w-24 rounded-[8px]" />
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          <SkeletonBlock className="h-4 w-44 rounded-full" />
          <SkeletonBlock className="h-8 w-28 rounded-[8px]" />
        </div>
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, index) => (
            <StudentSavedResourceCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function StudentBookmarksPageSkeleton() {
  return (
    <div className="min-h-full w-full max-w-full overflow-x-hidden bg-[var(--student-app-bg)] pb-[5.5rem] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      <div className="w-full max-w-full overflow-x-hidden md:flex md:min-h-0 md:flex-1 md:overflow-hidden">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[640px] min-w-0 overflow-x-hidden md:h-full md:min-h-0 md:max-w-[1180px] xl:max-w-[1280px]">
          <div className="grid min-h-[100dvh] min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)] overflow-x-hidden bg-[var(--student-surface)] md:h-full md:min-h-0 md:border-x md:border-[var(--student-border)]">
            <header className="sticky top-0 z-30 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 pb-4 pt-5 backdrop-blur-xl sm:px-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <SkeletonBlock className="h-9 w-40 rounded-[14px]" />
                  <div className="flex gap-2.5 md:hidden">
                    <SkeletonBlock className="h-10 w-10 rounded-full" />
                    <SkeletonBlock className="h-10 w-10 rounded-full" />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SkeletonBlock className="h-9 w-32 rounded-full" />
                  <SkeletonBlock className="h-9 w-24 rounded-full" />
                </div>
              </div>
            </header>
            <main className="min-h-0 min-w-0 overflow-x-hidden md:overflow-y-auto">
              {Array.from({ length: 5 }).map((_, index) => (
                <StudentPublicProfilePostSkeleton key={index} />
              ))}
            </main>
          </div>
          <aside className="hidden h-full w-[320px] shrink-0 overflow-hidden border-l border-[var(--student-border)] px-4 py-4 lg:block xl:w-[360px]">
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, index) => (
                <section
                  key={index}
                  className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]"
                >
                  <SkeletonBlock className="h-4 w-32 rounded-full" />
                  <SkeletonBlock className="mt-3 h-3 w-full rounded-full" />
                  <SkeletonBlock className="mt-2 h-3 w-4/5 rounded-full" />
                  {index === 0 ? (
                    <SkeletonBlock className="mt-4 h-9 w-28 rounded-full" />
                  ) : null}
                </section>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function StudentUpdatesSkeleton() {
  return (
    <div className="space-y-7 pb-4 sm:space-y-8">
      <StudentMobileIntroSkeleton />
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SkeletonBlock className="h-9 w-9 rounded-[14px]" />
            <SkeletonBlock className="h-6 w-36 rounded-full" />
          </div>
          <SkeletonBlock className="h-4 w-24 rounded-full" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <StudentListCardSkeleton key={index} />
          ))}
        </div>
      </section>
      <SkeletonBlock className="h-36 w-full rounded-[26px]" />
    </div>
  );
}

export function StudentSearchSkeleton() {
  return (
    <div className="-mx-4 min-h-[calc(100dvh-5rem)] bg-[var(--student-shell)] pb-6 sm:-mx-5 md:mx-0 md:min-h-0 md:bg-transparent">
      <header className="fixed inset-x-0 top-0 z-40 bg-[var(--student-shell)]/95 px-4 backdrop-blur-xl sm:px-6 md:static md:inset-auto md:z-30 md:-mx-6 md:border-b md:border-[var(--student-border)] md:px-6 lg:-mx-8 lg:px-8">
        <div className="flex h-16 items-center gap-2.5">
          <div className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-[var(--student-surface-alt)] px-4">
            <SkeletonBlock className="h-4.5 w-4.5 shrink-0 rounded-full" />
            <SkeletonBlock className="h-4 w-56 max-w-[68%] rounded-full" />
          </div>
          <SkeletonBlock className="h-10 w-10 shrink-0 rounded-full" />
        </div>
      </header>

      <div className="space-y-7 px-4 pb-4 pt-20 sm:px-6 md:px-0 md:pt-6">
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-4">
            <SkeletonBlock className="h-5 w-48 rounded-full" />
            <SkeletonBlock className="h-4 w-12 rounded-full" />
          </div>
          <div className="-mx-4 flex gap-3 overflow-hidden px-4 pb-1 sm:-mx-6 sm:px-6 md:mx-0 md:px-0">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex min-h-[82px] w-[200px] shrink-0 items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 shadow-sm"
              >
                <SkeletonBlock className="h-10 w-10 shrink-0 rounded-[12px]" />
                <div className="min-w-0 flex-1 space-y-2">
                  <SkeletonBlock className="h-4 w-24 rounded-full" />
                  <SkeletonBlock className="h-3 w-28 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-4">
            <SkeletonBlock className="h-5 w-36 rounded-full" />
            <SkeletonBlock className="h-4 w-12 rounded-full" />
          </div>
          <div className="overflow-hidden rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)]">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-3 border-b border-[var(--student-border)] px-3.5 py-3 last:border-b-0"
              >
                <SkeletonBlock className="h-11 w-10 shrink-0 rounded-[12px]" />
                <div className="min-w-0 flex-1 space-y-2">
                  <SkeletonBlock className="h-4 w-3/4 rounded-full" />
                  <SkeletonBlock className="h-3 w-32 rounded-full" />
                </div>
                <SkeletonBlock className="h-4 w-12 shrink-0 rounded-full" />
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-4">
            <SkeletonBlock className="h-5 w-36 rounded-full" />
            <SkeletonBlock className="h-4 w-12 rounded-full" />
          </div>
          <div className="-mx-4 flex gap-2.5 overflow-hidden px-4 pb-2 sm:-mx-5 sm:px-5 md:mx-0 md:px-0">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="flex min-h-[100px] w-[200px] shrink-0 flex-col justify-between rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] p-3.5"
              >
                <SkeletonBlock className="h-8 w-16 rounded-md" />
                <div className="space-y-2">
                  <SkeletonBlock className="h-4 w-full rounded-full" />
                  <SkeletonBlock className="h-4 w-3/4 rounded-full" />
                  <SkeletonBlock className="h-3 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

type StudentToolSkeletonVariant =
  | "assignment"
  | "flashcards"
  | "gpa"
  | "past-questions"
  | "pdf-chat"
  | "quiz"
  | "summarizer"
  | "timetable";

function StudentToolWorkspaceBodySkeleton({
  variant,
}: {
  variant: StudentToolSkeletonVariant;
}) {
  if (variant === "gpa") {
    return (
      <>
        <StudentToolStepSkeleton
          content={
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonBlock key={index} className="h-20 w-full rounded-[16px]" />
              ))}
            </div>
          }
        />
        <StudentToolStepSkeleton
          content={
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonBlock key={index} className="h-14 w-full rounded-[16px]" />
              ))}
            </div>
          }
        />
      </>
    );
  }

  if (variant === "timetable") {
    return (
      <>
        <StudentToolStepSkeleton
          content={
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 35 }).map((_, index) => (
                <SkeletonBlock key={index} className="aspect-square w-full rounded-[8px]" />
              ))}
            </div>
          }
        />
        <StudentToolStepSkeleton
          content={
            <div className="space-y-3">
              <SkeletonBlock className="h-11 w-36 rounded-full" />
              {Array.from({ length: 3 }).map((_, index) => (
                <SkeletonBlock key={index} className="h-16 w-full rounded-[16px]" />
              ))}
            </div>
          }
        />
      </>
    );
  }

  if (variant === "pdf-chat") {
    return (
      <>
        <StudentToolStepSkeleton
          content={
            <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-[var(--student-border)] bg-[var(--student-surface-alt)] p-5">
              <SkeletonBlock className="h-12 w-12 rounded-[16px]" />
              <SkeletonBlock className="h-5 w-40 rounded-full" />
              <SkeletonBlock className="h-4 w-56 max-w-full rounded-full" />
            </div>
          }
        />
        <StudentToolStepSkeleton
          content={
            <div className="space-y-3">
              <SkeletonBlock className="h-12 w-full rounded-[16px]" />
              <SkeletonBlock className="h-28 w-full rounded-[18px]" />
            </div>
          }
        />
      </>
    );
  }

  if (variant === "quiz" || variant === "flashcards") {
    return (
      <>
        <StudentToolStepSkeleton
          content={
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SkeletonBlock className="h-24 w-full rounded-[18px]" />
              <SkeletonBlock className="h-24 w-full rounded-[18px]" />
            </div>
          }
        />
        <StudentToolStepSkeleton
          content={
            <div className="space-y-3">
              <SkeletonBlock className="h-32 w-full rounded-[18px]" />
              <div className="grid grid-cols-2 gap-2">
                <SkeletonBlock className="h-11 w-full rounded-[12px]" />
                <SkeletonBlock className="h-11 w-full rounded-[12px]" />
              </div>
            </div>
          }
        />
      </>
    );
  }

  if (variant === "past-questions") {
    return (
      <>
        <StudentToolStepSkeleton
          content={
            <div className="grid grid-cols-2 gap-2 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-1">
              <SkeletonBlock className="h-11 w-full rounded-[10px]" />
              <SkeletonBlock className="h-11 w-full rounded-[10px]" />
            </div>
          }
        />
        <StudentToolStepSkeleton
          content={
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <SkeletonBlock className="h-12 w-full rounded-[14px]" />
                <SkeletonBlock className="h-12 w-full rounded-[14px]" />
              </div>
              <SkeletonBlock className="h-44 w-full rounded-[18px]" />
            </div>
          }
        />
      </>
    );
  }

  if (variant === "assignment") {
    return (
      <>
        <StudentToolStepSkeleton
          content={
            <div className="space-y-3">
              <SkeletonBlock className="h-28 w-full rounded-[18px]" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <SkeletonBlock className="h-16 w-full rounded-[16px]" />
                <SkeletonBlock className="h-16 w-full rounded-[16px]" />
                <SkeletonBlock className="h-16 w-full rounded-[16px]" />
              </div>
            </div>
          }
        />
        <StudentToolStepSkeleton
          content={
            <div className="space-y-3">
              <SkeletonBlock className="h-12 w-full rounded-[14px]" />
              <SkeletonBlock className="h-36 w-full rounded-[18px]" />
            </div>
          }
        />
      </>
    );
  }

  return (
    <>
      <StudentToolStepSkeleton
        content={
          <div className="grid grid-cols-2 gap-3">
            <SkeletonBlock className="h-24 w-full rounded-[18px]" />
            <SkeletonBlock className="h-24 w-full rounded-[18px]" />
          </div>
        }
      />

      <StudentToolStepSkeleton
        content={
          <div className="space-y-3">
            <SkeletonBlock className="h-44 w-full rounded-[18px]" />
            <div className="grid grid-cols-[auto_1fr] gap-2.5">
              <SkeletonBlock className="h-12 w-24 rounded-[14px]" />
              <SkeletonBlock className="h-12 w-full rounded-[14px]" />
            </div>
          </div>
        }
      />
    </>
  );
}

export function StudentToolWorkspaceSkeleton({
  variant = "summarizer",
}: {
  variant?: StudentToolSkeletonVariant;
}) {
  return (
    <div className="space-y-4 pb-6 pt-1">
      <StudentFloatingHeaderSkeleton />
      <div className="space-y-4 pb-1">
        <StudentToolHeroSkeleton />
        <StudentToolWorkspaceBodySkeleton variant={variant} />

        <SkeletonBlock className="h-14 w-full rounded-[18px]" />
      </div>
    </div>
  );
}

export function StudentDetailSkeleton() {
  return (
    <div className="space-y-5 pb-4 pt-1">
      <StudentFloatingHeaderSkeleton />
      <div className="group relative overflow-hidden rounded-[28px] border border-[var(--student-border)] bg-[var(--student-surface)] p-6 shadow-[var(--student-shadow)]">
        <div className="space-y-4">
          <SkeletonBlock className="h-5 w-20 rounded-full" />
          <SkeletonBlock className="h-9 w-64 rounded-[16px]" />
          <SkeletonBlock className="h-4 w-full rounded-full" />
          <SkeletonBlock className="h-4 w-5/6 rounded-full" />
        </div>
      </div>
      <div className="space-y-3">
        <SkeletonBlock className="h-28 w-full rounded-[24px]" />
        <SkeletonBlock className="h-28 w-full rounded-[24px]" />
      </div>
    </div>
  );
}
