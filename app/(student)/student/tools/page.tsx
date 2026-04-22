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
            <h1 className="text-[2.25rem] font-semibold leading-none tracking-tight text-[var(--student-text)]">
              Tools
            </h1>
            <p className="pt-2 text-[15px] leading-6 text-[var(--student-text-muted)]">
              Study smarter, not harder.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <StudentNotificationsTrigger
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
              iconClassName="h-[18px] w-[18px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-indigo-500"
              srLabel="Open notifications"
            />
            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials="D"
              tone="violet"
              className="h-11 w-11 shrink-0 rounded-full border border-[var(--student-border)]"
            />
          </div>
        </div>

        <label className="group flex items-center gap-3 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] transition focus-within:border-indigo-400">
          <Search className="h-[19px] w-[19px] text-[var(--student-text-soft)] transition group-focus-within:text-[var(--student-accent)]" />
          <input
            type="text"
            placeholder="Search tools..."
            className="w-full bg-transparent text-[15px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
          />
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border-l border-[var(--student-border)] pl-3 text-[var(--student-text-muted)]">
            <SlidersHorizontal className="h-[18px] w-[18px]" />
          </div>
        </label>
      </section>

      <section className="space-y-4">
        <StudentSectionHeader title="Quick Picks" href="/student/tools" />

        <div className="grid grid-cols-4 gap-3">
          {quickPicks.map((tool) => (
            <StudentToolsPageQuickPickCard key={tool.label} tool={tool} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
          All Tools
        </h2>

        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {toolFilters.map((filter, index) => (
            <button
              key={filter}
              type="button"
              className={`shrink-0 rounded-full border px-4 py-3 text-[13px] font-medium transition ${
                index === 0
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)]"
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

      <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,rgba(79,70,229,0.10)_100%)] px-5 py-5 shadow-[0_16px_32px_rgba(79,70,229,0.1)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[22px]">👑</p>
            <h2 className="mt-2 text-[22px] font-semibold tracking-tight text-[var(--student-text)]">
              Want more powerful tools?
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-[var(--student-text-muted)]">
              Unlock AI, PDF Chat, and advanced features with Pro.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex shrink-0 rounded-full bg-[var(--student-accent)] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700"
          >
            Go Pro
          </button>
        </div>
      </section>
    </div>
  );
}
