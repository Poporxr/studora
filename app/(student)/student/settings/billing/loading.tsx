function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-[18px] bg-[var(--student-surface-alt)] ${className}`}
    />
  );
}

export default function StudentBillingLoading() {
  return (
    <div className="space-y-7 pb-10 sm:space-y-8">
      <section className="space-y-3">
        <SkeletonBox className="h-4 w-36" />
        <SkeletonBox className="h-9 w-44" />
        <SkeletonBox className="h-5 max-w-[42rem]" />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <SkeletonBox className="h-52" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <SkeletonBox className="h-36" />
          <SkeletonBox className="h-36" />
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-44" />
          <SkeletonBox className="h-5 max-w-[28rem]" />
        </div>
        <SkeletonBox className="h-80" />
      </section>
    </div>
  );
}
