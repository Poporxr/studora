export default function AssignmentAnalyzerLoading() {
  return (
    <div className="space-y-4 pb-6 pt-1">
      <div className="flex items-center justify-between">
        <div className="h-10 w-10 rounded-full border border-[#e2e8f0] bg-white" />
        <div className="flex gap-2">
          <div className="h-10 w-10 rounded-full border border-[#e2e8f0] bg-white" />
          <div className="h-10 w-10 rounded-full border border-[#e2e8f0] bg-white" />
        </div>
      </div>

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.06)]">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-[18px] bg-slate-100" />
          <div className="flex-1 space-y-3">
            <div className="h-4 w-20 rounded-full bg-slate-100" />
            <div className="h-5 w-48 rounded-full bg-slate-100" />
            <div className="h-3 w-full rounded-full bg-slate-100" />
            <div className="h-3 w-3/4 rounded-full bg-slate-100" />
          </div>
        </div>
      </div>

      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]"
        >
          <div className="h-4 w-40 rounded-full bg-slate-100" />
          <div className="mt-4 h-24 rounded-[18px] bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
