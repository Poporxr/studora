import Link from "next/link";

import type { StudentQuickTool } from "./student-tools-data";

export function StudentToolQuickCard({
  tool,
}: {
  tool: StudentQuickTool;
}) {
  const Icon = tool.icon;

  return (
    <Link href={tool.href} className="group block space-y-3">
      <div className="flex aspect-square items-center justify-center rounded-[var(--radius-lg)] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_16px_28px_rgba(15,23,42,0.08)]">
        <div
          className={`flex h-[58px] w-[58px] items-center justify-center rounded-[18px] p-[1px] ring-1 ${tool.iconSurface}`}
        >
          <div
            className={`flex h-full w-full items-center justify-center rounded-[17px] shadow-sm ${tool.iconCore}`}
          >
            <Icon className="h-6 w-6 text-white" strokeWidth={2.2} />
          </div>
        </div>
      </div>

      <div className="space-y-1">
        <h3 className="text-[14px] font-semibold tracking-tight text-slate-950">
          {tool.label}
        </h3>
        <p className="text-[12px] leading-5 text-slate-500">{tool.description}</p>
      </div>
    </Link>
  );
}
