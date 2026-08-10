function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-[18px] bg-[var(--student-surface-alt)] ${className}`}
    />
  );
}

export default function StudentSubscriptionLoading() {
  return (
    <div className="space-y-7 pb-10 sm:space-y-8">
      <section className="space-y-3">
        <SkeletonBox className="h-4 w-44" />
        <SkeletonBox className="h-9 w-72" />
        <SkeletonBox className="h-5 max-w-[42rem]" />
      </section>

      <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[var(--student-surface)] p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <SkeletonBox className="h-11 w-11" />
              <div className="space-y-2">
                <SkeletonBox className="h-3 w-28" />
                <SkeletonBox className="h-7 w-52" />
              </div>
            </div>
            <SkeletonBox className="h-20 max-w-[42rem]" />
          </div>
          <SkeletonBox className="h-32" />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <SkeletonBox className="h-36" />
        <SkeletonBox className="h-36" />
        <SkeletonBox className="h-36" />
      </section>

      <section className="space-y-4">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-32" />
          <SkeletonBox className="h-5 max-w-[38rem]" />
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <SkeletonBox className="h-[26rem]" />
          <SkeletonBox className="h-[26rem]" />
          <SkeletonBox className="h-[26rem]" />
        </div>
      </section>
    </div>
  );
}
