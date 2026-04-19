import Link from "next/link";
import { ChevronRight, Lock } from "lucide-react";

import type { StudentToolItem } from "./student-tools-data";

function ToolBadge({
  label,
  tone,
}: {
  label: string;
  tone: StudentToolItem["badgeTone"];
}) {
  if (tone === "pro") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-700 ring-1 ring-indigo-100">
        <Lock className="h-3 w-3" strokeWidth={2.2} />
        {label}
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-700 ring-1 ring-emerald-100">
      {label}
    </span>
  );
}

export function StudentToolCard({
  tool,
}: {
  tool: StudentToolItem;
}) {
  const Icon = tool.icon;

  return (
    <Link
      href={tool.href}
      className="group flex h-full flex-col rounded-[var(--radius-lg)] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_16px_32px_rgba(15,23,42,0.08)]"
    >
      <div className="flex items-start justify-between gap-3">
        <ToolBadge label={tool.badge} tone={tool.badgeTone} />
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] ${tool.iconSurface} ${tool.iconColor}`}
        >
          <Icon className="h-6 w-6" strokeWidth={2.2} />
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition group-hover:bg-indigo-50 group-hover:text-indigo-600">
          <ChevronRight className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-[16px] font-semibold tracking-tight text-slate-950">
          {tool.label}
        </h3>
        <p className="mt-1 text-[13px] leading-6 text-slate-500">
          {tool.description}
        </p>
      </div>
    </Link>
  );
}
