import { Calculator } from "lucide-react";

import { FreeBadge } from "./student-gpa-calculator-shared-ui";

export function GpaHero() {
  return (
    <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)] sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] border border-emerald-100 bg-[linear-gradient(180deg,#ecfdf5_0%,#d1fae5_100%)] shadow-[0_10px_24px_rgba(16,185,129,0.12)] sm:h-[72px] sm:w-[72px] sm:rounded-[20px]">
            <Calculator className="h-7 w-7 text-emerald-600 sm:h-8 sm:w-8" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <FreeBadge />
            <h1 className="mt-2.5 text-[20px] font-semibold leading-tight tracking-tight text-slate-950">
              GPA Calculator
            </h1>
            <p className="mt-1.5 max-w-[28rem] text-[13px] leading-6 text-slate-500 sm:text-[14px]">
              Calculate your GPA instantly and track your academic progress.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
