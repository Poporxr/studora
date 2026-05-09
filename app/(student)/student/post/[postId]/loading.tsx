export default function StudentSinglePostLoading() {
  return (
    <div className="min-h-[100dvh] bg-white dark:bg-slate-950">
      <div className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-14 max-w-[680px] items-center justify-between px-4 sm:px-6 md:px-0">
          <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-slate-900" />
          <div className="h-4 w-16 rounded-full bg-slate-100 dark:bg-slate-900" />
          <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-slate-900" />
        </div>
      </div>
      <main className="mx-auto max-w-[680px] px-4 py-5 sm:px-6 md:px-0">
        <div className="flex gap-3">
          <div className="h-11 w-11 rounded-full bg-slate-100 dark:bg-slate-900" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-4 w-40 rounded-full bg-slate-100 dark:bg-slate-900" />
            <div className="h-3 w-56 rounded-full bg-slate-100 dark:bg-slate-900" />
          </div>
        </div>
        <div className="mt-5 space-y-3">
          <div className="h-7 w-4/5 rounded-full bg-slate-100 dark:bg-slate-900" />
          <div className="h-4 w-full rounded-full bg-slate-100 dark:bg-slate-900" />
          <div className="h-4 w-3/4 rounded-full bg-slate-100 dark:bg-slate-900" />
          <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-900" />
        </div>
      </main>
    </div>
  );
}
