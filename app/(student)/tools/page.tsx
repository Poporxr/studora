import { Search, SlidersHorizontal } from "lucide-react";

import { DefaultImage } from "../_components/default-image";
import { StudentNotificationsTrigger } from "../_components/student-notifications";
import { StudentSectionHeader } from "../_components/student-section-header";
import { StudentToolsPageQuickPickCard } from "../_components/student-tools-page-quick-pick-card";
import { StudentToolsPageToolCard } from "../_components/student-tools-page-tool-card";
import {
  allTools,
  quickPicks,
  toolFilters,
} from "../_components/student-tools-page-data";

export default function ToolsPage() {
  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      <section className="space-y-5 pt-1 md:hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[2.25rem] font-semibold leading-none tracking-tight text-slate-950">
              Tools
            </h1>
            <p className="pt-2 text-[15px] leading-6 text-slate-500">
              Study smarter, not harder.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <StudentNotificationsTrigger
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
              iconClassName="h-[18px] w-[18px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-indigo-500"
              srLabel="Open notifications"
            />
            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials="D"
              tone="violet"
              className="h-11 w-11 shrink-0 rounded-full border border-[#e2e8f0]"
            />
          </div>
        </div>

        <label className="group flex items-center gap-3 rounded-[18px] border border-[#e2e8f0] bg-white px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition focus-within:border-indigo-400">
          <Search className="h-[19px] w-[19px] text-slate-400 transition group-focus-within:text-indigo-600" />
          <input
            type="text"
            placeholder="Search tools..."
            className="w-full bg-transparent text-[15px] text-slate-800 outline-none placeholder:text-slate-400"
          />
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border-l border-slate-100 pl-3 text-slate-500">
            <SlidersHorizontal className="h-[18px] w-[18px]" />
          </div>
        </label>
      </section>

      <section className="space-y-4">
        <StudentSectionHeader title="Quick Picks" href="/tools" />

        <div className="grid grid-cols-4 gap-3">
          {quickPicks.map((tool) => (
            <StudentToolsPageQuickPickCard key={tool.label} tool={tool} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-[18px] font-semibold tracking-tight text-slate-950">
          All Tools
        </h2>

        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {toolFilters.map((filter, index) => (
            <button
              key={filter}
              type="button"
              className={`shrink-0 rounded-full border px-4 py-3 text-[13px] font-medium transition ${
                index === 0
                  ? "border-indigo-200 bg-indigo-600 text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)]"
                  : "border-[#e2e8f0] bg-white text-slate-600"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {allTools.map((tool) => (
            <StudentToolsPageToolCard key={tool.name} tool={tool} />
          ))}
        </div>
      </section>

      <section className="rounded-[24px] border border-indigo-100 bg-[linear-gradient(180deg,#eef2ff_0%,#e0e7ff_100%)] px-5 py-5 shadow-[0_16px_32px_rgba(79,70,229,0.1)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[22px]">👑</p>
            <h2 className="mt-2 text-[22px] font-semibold tracking-tight text-slate-950">
              Want more powerful tools?
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-slate-600">
              Unlock AI, PDF Chat, and advanced features with Pro.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex shrink-0 rounded-full bg-indigo-600 px-5 py-3 text-[15px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700"
          >
            Go Pro
          </button>
        </div>
      </section>
    </div>
  );
}
