"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { StudentAccountMenuTrigger } from "../../student-account-drawer";
import { StudentNotificationsTrigger } from "../../student-notifications";
import { StudentToolsPageToolCard } from "./student-tools-page-tool-card";
import {
  allTools,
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
        tool.categories.some((category) =>
          category.toLowerCase().includes(query),
        );

      return matchesCategory && matchesSearch;
    });
  }, [activeFilter, search]);

  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      {/* Mobile header */}
      <section className="space-y-5 pt-1 md:hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[2.25rem] font-black leading-none tracking-tight text-slate-950 dark:text-white">
              Tools
            </h1>
            <p className="pt-2 text-[15px] leading-6 text-slate-500 dark:text-white/40">
              Study smarter, not harder.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <StudentNotificationsTrigger
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-400 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/40 dark:hover:bg-white/[0.08] dark:hover:text-white/70"
              iconClassName="h-[18px] w-[18px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-[var(--student-accent)]"
              srLabel="Open notifications"
            />
            <StudentAccountMenuTrigger
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition hover:border-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-300 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:focus-visible:ring-white/20"
              imageClassName="h-10 w-10 rounded-full object-cover"
              fallbackClassName="h-10 w-10 rounded-full"
            />
          </div>
        </div>

        {/* Search bar */}
        <label className="group flex h-11 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition focus-within:border-slate-300 focus-within:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:focus-within:border-white/[0.16] dark:focus-within:bg-white/[0.06]">
          <Search
            className="h-[17px] w-[17px] shrink-0 text-slate-400 transition group-focus-within:text-slate-600 dark:text-white/30 dark:group-focus-within:text-white/60"
            strokeWidth={2}
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tools..."
            className="w-full bg-transparent text-[14px] text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-white/25"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear tool search"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:bg-white/[0.08] dark:text-white/40 dark:hover:bg-white/[0.14] dark:hover:text-white/70"
            >
              <X className="h-3 w-3" strokeWidth={2} />
            </button>
          ) : (
            <div className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 dark:text-white/25">
              <SlidersHorizontal className="h-[16px] w-[16px]" strokeWidth={2} />
            </div>
          )}
        </label>
      </section>
      {/* All tools */}
      <section className="space-y-4">

        {/* Filter pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {toolFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition ${
                activeFilter === filter
                  ? "border-transparent bg-slate-950 text-white dark:bg-white dark:text-[#0d0d0f]"
                  : "border-slate-200/80 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/40 dark:hover:border-white/[0.14] dark:hover:bg-white/[0.07] dark:hover:text-white/70"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {filteredTools.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => (
              <StudentToolsPageToolCard key={tool.name} tool={tool} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-12 text-center shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.07] dark:bg-[#141416]">
            <h2 className="text-[15px] font-semibold text-slate-950 dark:text-white">No tools found</h2>
            <p className="mt-1 text-[13px] leading-6 text-slate-500 dark:text-white/35">
              Try a different filter or search keyword.
            </p>
          </div>
        )}
      </section>

      {/* Pro upsell */}
      <section className="rounded-xl border border-slate-200/80 bg-white px-5 py-5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.1] dark:bg-[#141416]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10.5px] font-black uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Pro
            </p>
            <h2 className="mt-2 text-[22px] font-black tracking-tight text-slate-950 dark:text-white">
              Want more Sage access?
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-slate-500 dark:text-white/40">
              Unlock longer Sage history, document context, post context, bookmarks, and higher limits with Pro.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex shrink-0 rounded-xl bg-slate-950 px-5 py-3 text-[14px] font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-[#0d0d0f] dark:hover:opacity-90"
          >
            Go Pro
          </button>
        </div>
      </section>
    </div>
  );
}
