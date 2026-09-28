import { X } from "lucide-react";

export function CommentSkeletonList() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="grid animate-pulse grid-cols-[36px_minmax(0,1fr)] gap-2">
          <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="min-w-0">
            <div className="h-3.5 w-32 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="mt-2 h-3 w-full rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="mt-1.5 h-3 w-3/5 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          </div>
        </div>
      ))}
    </div>
  );
}


export function StudentDiscussionsLoading({ onClose }: { onClose?: () => void }) {
  return <div role="status" aria-label="Loading discussions" className="flex h-full min-h-0 flex-col bg-white text-slate-900 dark:bg-[#111] dark:text-slate-100">
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 px-3 dark:border-white/10">
      <h2 className="text-[15px] font-bold">Discussions</h2>
      {onClose ? <button type="button" aria-label="Close discussions" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full"><X className="h-5 w-5" /></button> : null}
    </header>
    <div className="min-h-0 flex-1 px-3 py-3"><CommentSkeletonList /></div>
  </div>;
}
