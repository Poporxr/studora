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
      className="flex flex-col items-center gap-2.5 text-center"
    >
      <div
        className={`flex h-[72px] w-[72px] items-center justify-center rounded-[22px] border border-[var(--student-border)] shadow-[var(--student-shadow)] ${tool.color} dark:border-[var(--student-border-strong)] dark:brightness-90`}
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
