import type { CSSProperties } from "react";

function AdminSkeletonBlock({
  className,
  style,
}: {
  className: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`animate-pulse rounded-[14px] bg-[linear-gradient(90deg,rgba(30,41,59,0.72)_0%,rgba(51,65,85,0.72)_46%,rgba(30,41,59,0.72)_100%)] ${className}`}
      style={style}
    />
  );
}

function AdminStatCardSkeleton() {
  return (
    <article className="rounded-[16px] border border-white/[0.06] bg-[linear-gradient(180deg,#0f172a_0%,#0b1120_100%)] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.18)]">
      <div className="flex items-start justify-between gap-3">
        <AdminSkeletonBlock className="h-3 w-20 rounded-full" />
        <AdminSkeletonBlock className="h-7 w-7 rounded-[8px]" />
      </div>
      <div className="mt-3 flex items-end justify-between gap-4">
        <AdminSkeletonBlock className="h-7 w-20 rounded-[10px]" />
        <AdminSkeletonBlock className="h-5 w-14 rounded-full" />
      </div>
      <AdminSkeletonBlock className="mt-2 h-3 w-24 rounded-full" />
    </article>
  );
}

function AdminTableRowSkeleton({ index }: { index: number }) {
  return (
    <div className="grid min-w-[760px] grid-cols-[minmax(250px,1.6fr)_1fr_0.8fr_0.7fr_40px] items-center gap-4 border-t border-[#1a2238] px-4 py-3">
      <div className="flex items-center gap-3">
        <AdminSkeletonBlock className="h-10 w-10 rounded-[12px]" />
        <div className="min-w-0 flex-1 space-y-2">
          <AdminSkeletonBlock
            className={`h-4 rounded-full ${index % 2 === 0 ? "w-44" : "w-56"}`}
          />
          <AdminSkeletonBlock className="h-3 w-36 rounded-full" />
        </div>
      </div>
      <AdminSkeletonBlock className="h-5 w-28 rounded-full" />
      <AdminSkeletonBlock className="h-5 w-20 rounded-full" />
      <AdminSkeletonBlock className="h-5 w-16 rounded-full" />
      <AdminSkeletonBlock className="h-8 w-8 rounded-full" />
    </div>
  );
}

function AdminDataPanelSkeleton() {
  return (
    <section className="overflow-hidden rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
      <div className="flex flex-col gap-3 border-b border-[#1a2238] px-4 py-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <AdminSkeletonBlock className="h-5 w-36 rounded-full" />
          <AdminSkeletonBlock className="h-3 w-56 max-w-full rounded-full" />
        </div>
        <div className="flex gap-2">
          <AdminSkeletonBlock className="h-9 w-28 rounded-[10px]" />
          <AdminSkeletonBlock className="h-9 w-9 rounded-[10px]" />
        </div>
      </div>
      <div className="overflow-x-hidden">
        {Array.from({ length: 6 }).map((_, index) => (
          <AdminTableRowSkeleton key={index} index={index} />
        ))}
      </div>
    </section>
  );
}

function AdminChartPanelSkeleton() {
  return (
    <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div className="space-y-2">
          <AdminSkeletonBlock className="h-5 w-40 rounded-full" />
          <AdminSkeletonBlock className="h-3 w-52 max-w-full rounded-full" />
        </div>
        <AdminSkeletonBlock className="h-8 w-24 rounded-full" />
      </div>
      <div className="flex h-64 items-end gap-3 rounded-[14px] border border-[#1a2238] bg-[#0a1020] p-4">
        {[45, 72, 58, 82, 64, 90, 70, 78].map((height, index) => (
          <AdminSkeletonBlock
            key={index}
            className="w-full rounded-t-[10px]"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </section>
  );
}

function AdminDetailPanelSkeleton() {
  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.75fr)]">
      <div className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4">
        <div className="flex items-start gap-4">
          <AdminSkeletonBlock className="h-14 w-14 rounded-[14px]" />
          <div className="min-w-0 flex-1 space-y-3">
            <AdminSkeletonBlock className="h-6 w-56 max-w-full rounded-full" />
            <AdminSkeletonBlock className="h-4 w-72 max-w-full rounded-full" />
            <AdminSkeletonBlock className="h-4 w-44 rounded-full" />
          </div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <AdminSkeletonBlock key={index} className="h-16 w-full rounded-[12px]" />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <AdminSkeletonBlock className="h-36 w-full rounded-[16px]" />
        <AdminSkeletonBlock className="h-36 w-full rounded-[16px]" />
      </div>
    </section>
  );
}

export function AdminRouteSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1180px] space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <AdminSkeletonBlock className="h-7 w-48 rounded-[10px]" />
          <AdminSkeletonBlock className="h-4 w-80 max-w-full rounded-full" />
        </div>
        <AdminSkeletonBlock className="h-10 w-36 rounded-[12px]" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <AdminStatCardSkeleton key={index} />
        ))}
      </div>

      <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <AdminChartPanelSkeleton />
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-1">
          <AdminSkeletonBlock className="h-48 w-full rounded-[16px]" />
          <AdminSkeletonBlock className="h-48 w-full rounded-[16px]" />
        </div>
      </div>

      <AdminDataPanelSkeleton />
      <AdminDetailPanelSkeleton />
    </div>
  );
}
