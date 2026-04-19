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
      className="flex flex-col gap-3 rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)]"
    >
      <div className="flex items-start justify-between gap-2">
        <StudentToolsPageTierBadge tier={tool.tier} />
        <div
          className={`flex h-[42px] w-[42px] items-center justify-center rounded-[13px] border ${tool.border} ${tool.accent} dark:border-[var(--student-border-strong)] dark:brightness-90`}
        >
          <Icon className={`h-[19px] w-[19px] ${tool.iconColor}`} strokeWidth={2} />
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-[var(--student-text)]">
            {tool.name}
          </h3>
          <p className="mt-1 text-[13px] text-[var(--student-text-muted)]">{tool.desc}</p>
        </div>

        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]">
          <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
        </span>
      </div>
    </Link>
  );
}
