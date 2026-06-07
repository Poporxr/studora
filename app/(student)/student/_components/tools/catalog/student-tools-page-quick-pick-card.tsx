import Link from "next/link";

import type { StudentToolsQuickPick } from "./student-tools-page-data";

export function StudentToolsPageQuickPickCard({
  tool,
}: {
  tool: StudentToolsQuickPick;
}) {
  const Icon = tool.icon;

  return (
    <Link
      href={tool.href}
      className="group flex flex-col items-center gap-2.5 text-center"
    >
      <div
        className={`flex h-[68px] w-[68px] items-center justify-center rounded-[14px] border border-[var(--student-border)] transition group-hover:border-[var(--student-border-strong)] ${tool.color}`}
      >
        <Icon className={`h-6 w-6 ${tool.iconColor}`} strokeWidth={2} />
      </div>
      <div className="w-full">
        <p className="truncate text-[11.5px] font-semibold leading-none text-[var(--student-text)] sm:text-[12px]">
          {tool.label}
        </p>
        <p className="mt-1 truncate text-[11px] text-[var(--student-text-soft)]">{tool.sub}</p>
      </div>
    </Link>
  );
}
