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
      className="group flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-4 shadow-[0_2px_8px_rgba(15,23,42,0.05)] transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-none dark:hover:border-white/[0.13] dark:hover:bg-[#1c1c20]"
    >
      <div className="flex items-start justify-between gap-2">
        <StudentToolsPageTierBadge tier={tool.tier} />

        {/* Tool icon */}
        <div
          className={`flex h-[42px] w-[42px] items-center justify-center rounded-[10px] border ${tool.border} ${tool.accent}`}
        >
          <Icon
            className={`h-[19px] w-[19px] ${tool.iconColor}`}
            strokeWidth={2}
          />
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-bold leading-snug tracking-tight text-slate-950 dark:text-white">
            {tool.name}
          </h3>
          <p className="mt-1 text-[13px] leading-[1.45] text-slate-500 dark:text-white/45">
            {tool.desc}
          </p>
        </div>

        {/* Arrow */}
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-slate-200/80 bg-slate-50 text-slate-400 transition group-hover:border-slate-300 group-hover:bg-white group-hover:text-slate-700 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-white/25 dark:group-hover:border-white/[0.12] dark:group-hover:bg-white/[0.07] dark:group-hover:text-white/60">
          <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
        </span>
      </div>
    </Link>
  );
}
