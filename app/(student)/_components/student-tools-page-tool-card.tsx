import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { StudentToolsTool } from "./student-tools-page-data";
import { StudentToolsPageTierBadge } from "./student-tools-page-tier-badge";

export function StudentToolsPageToolCard({
  tool,
}: {
  tool: StudentToolsTool;
}) {
  const Icon = tool.icon;

  return (
    <Link
      href={tool.href}
      className="flex flex-col gap-3 rounded-[22px] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition hover:border-indigo-100"
    >
      <div className="flex items-start justify-between gap-2">
        <StudentToolsPageTierBadge tier={tool.tier} />
        <div
          className={`flex h-[42px] w-[42px] items-center justify-center rounded-[13px] border ${tool.border} ${tool.accent}`}
        >
          <Icon className={`h-[19px] w-[19px] ${tool.iconColor}`} strokeWidth={2} />
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-slate-900">
            {tool.name}
          </h3>
          <p className="mt-1 text-[13px] text-slate-500">{tool.desc}</p>
        </div>

        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-slate-50 text-slate-400 transition hover:border-indigo-200 hover:text-indigo-600">
          <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
        </span>
      </div>
    </Link>
  );
}
