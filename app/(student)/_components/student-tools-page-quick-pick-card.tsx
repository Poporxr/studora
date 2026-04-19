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
        className={`flex h-[72px] w-[72px] items-center justify-center rounded-[22px] border border-slate-100 shadow-[0_10px_24px_rgba(15,23,42,0.07)] ${tool.color}`}
      >
        <Icon className={`h-6 w-6 ${tool.iconColor}`} strokeWidth={2} />
      </div>
      <div className="w-full">
        <p className="truncate text-[11.5px] font-semibold leading-none text-slate-800 sm:text-[12px]">
          {tool.label}
        </p>
        <p className="mt-1 truncate text-[11px] text-slate-400">{tool.sub}</p>
      </div>
    </Link>
  );
}
