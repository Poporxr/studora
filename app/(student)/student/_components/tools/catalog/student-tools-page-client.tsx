"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { StudentAccountMenuTrigger } from "../../student-account-drawer";
import { StudentNotificationsTrigger } from "../../student-notifications";
import { StudentSectionHeader } from "../../student-section-header";
import { StudentToolsPageQuickPickCard } from "./student-tools-page-quick-pick-card";
import { StudentToolsPageToolCard } from "./student-tools-page-tool-card";
import {
  allTools,
  quickPicks,
  toolFilters,
  type StudentToolsTool,
} from "./student-tools-page-data";

type ToolFilter = (typeof toolFilters)[number];

function matchesFilter(tool: StudentToolsTool, filter: ToolFilter) {
  return filter === "All" || tool.categories.includes(filter);
}

export function StudentToolsPageClient() {
  const [activeFilter, setActiveFilter] = useState<ToolFilter>("All");
  const [search, setSearch] = useState("");

  const filteredTools = useMemo(() => {
    const query = search.trim().toLowerCase();

    return allTools.filter((tool) => {
      const matchesCategory = matchesFilter(tool, activeFilter);
      const matchesSearch =
        !query ||
        tool.name.toLowerCase().includes(query) ||
        tool.desc.toLowerCase().includes(query) ||
        tool.categories.some((category) => category.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [activeFilter, search]);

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
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
              iconClassName="h-[18px] w-[18px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-[var(--student-accent-soft)]0"
              srLabel="Open notifications"
            />
            <StudentAccountMenuTrigger
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--student-app-bg)]"
              imageClassName="h-10 w-10 rounded-full object-cover"
              fallbackClassName="h-10 w-10 rounded-full"
            />
          </div>
        </div>

        <label className="group flex items-center gap-3 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] transition focus-within:border-[var(--student-accent-border)]">
          <Search className="h-[19px] w-[19px] text-[var(--student-text-soft)] transition group-focus-within:text-[var(--student-accent)]" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tools..."
            className="w-full bg-transparent text-[15px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear tool search"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-[var(--student-text-muted)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border-l border-[var(--student-border)] pl-3 text-[var(--student-text-muted)]">
              <SlidersHorizontal className="h-[18px] w-[18px]" />
            </div>
          )}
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
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
            All Tools
          </h2>
          <span className="text-[12px] text-[var(--student-text-muted)]">
            {filteredTools.length} found
          </span>
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {toolFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-full border px-4 py-3 text-[13px] font-medium transition ${
                activeFilter === filter
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {filteredTools.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => (
              <StudentToolsPageToolCard key={tool.name} tool={tool} />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No tools found
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Try a different filter or search keyword.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,rgba(29,155,240,0.10)_100%)] px-5 py-5 shadow-[0_16px_32px_rgba(29,155,240,0.1)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[22px]">Crown</p>
            <h2 className="mt-2 text-[22px] font-semibold tracking-tight text-[var(--student-text)]">
              Want more powerful tools?
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-[var(--student-text-muted)]">
              Unlock AI, PDF Chat, flashcards, and advanced features with Pro.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex shrink-0 rounded-full bg-[var(--student-accent)] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_10px_22px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)]"
          >
            Go Pro
          </button>
        </div>
      </section>
    </div>
  );
}
