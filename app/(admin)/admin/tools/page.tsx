"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Eye,
  FileSearch,
  MessageSquare,
  MoreVertical,
  Plus,
  Search,
  Settings,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Wand2,
  Zap,
} from "lucide-react";
import { AdminConfirmModal } from "../_components/AdminConfirmModal";

type ConfirmAction = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "success" | "default";
};

const stats = [
  {
    label: "Total Tools",
    value: "12",
    delta: "2 new",
    up: true,
    sub: "platform modules",
    icon: Bot,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Active Tools",
    value: "9",
    delta: "75%",
    up: true,
    sub: "currently enabled",
    icon: Sparkles,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
  {
    label: "AI Tool Usage",
    value: "12,847",
    delta: "12.5%",
    up: true,
    sub: "this month",
    icon: Wand2,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Unique Users",
    value: "4,201",
    delta: "8.3%",
    up: true,
    sub: "weekly reach",
    icon: Users,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Disabled Tools",
    value: "3",
    delta: "1 tool",
    up: false,
    sub: "needs review",
    icon: Settings,
    iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
  },
] as const;

const tools = [
  {
    id: "TOOL-201",
    name: "AI Writing Assistant",
    description: "Grammar, clarity, and rewriting support for student drafts.",
    icon: Wand2,
    iconTone: "bg-violet-500/14 text-violet-200",
    category: "AI",
    categoryTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    users: "3,842 users",
    usersMeta: "5,201 this week",
    version: "v2.1.0",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "TOOL-184",
    name: "Plagiarism Checker",
    description: "Similarity scans for uploaded submissions and learning resources.",
    icon: FileSearch,
    iconTone: "bg-rose-500/14 text-rose-200",
    category: "Moderation",
    categoryTone: "border-rose-500/18 bg-rose-500/14 text-rose-200",
    users: "2,104 users",
    usersMeta: "3,847 this week",
    version: "v1.4.2",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "TOOL-117",
    name: "Smart Summarizer",
    description: "Condenses lecture notes and PDFs into fast study summaries.",
    icon: Sparkles,
    iconTone: "bg-sky-500/14 text-sky-200",
    category: "AI",
    categoryTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    users: "1,903 users",
    usersMeta: "2,109 this week",
    version: "v1.2.0",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "TOOL-166",
    name: "Study Q&A Bot",
    description: "Answers course questions from uploaded materials and notes.",
    icon: MessageSquare,
    iconTone: "bg-blue-500/14 text-blue-200",
    category: "AI",
    categoryTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    users: "1,241 users",
    usersMeta: "1,690 this week",
    version: "v1.0.4",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "TOOL-103",
    name: "Resource Recommender",
    description: "Personalized suggestions based on course activity and usage history.",
    icon: Zap,
    iconTone: "bg-amber-500/14 text-amber-200",
    category: "ML",
    categoryTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    users: "987 users",
    usersMeta: "4,302 this week",
    version: "v1.1.0",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "TOOL-154",
    name: "Code Formatter",
    description: "Formats and highlights code snippets for CS resource uploads.",
    icon: Cpu,
    iconTone: "bg-slate-500/14 text-slate-200",
    category: "Utility",
    categoryTone: "border-slate-500/18 bg-slate-500/10 text-slate-300",
    users: "412 users",
    usersMeta: "891 this week",
    version: "v1.0.1",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "TOOL-089",
    name: "Lecture Transcriber",
    description: "Speech-to-text transcription for recorded lecture uploads.",
    icon: Bot,
    iconTone: "bg-fuchsia-500/14 text-fuchsia-200",
    category: "AI",
    categoryTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    users: "0 users",
    usersMeta: "0 this week",
    version: "v0.9.0-beta",
    status: "Inactive",
    statusTone: "border-slate-500/18 bg-slate-500/10 text-slate-300",
  },
] as const;

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

export default function AdminTools() {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Tools
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Configure and manage platform tools and AI modules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Tools
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            Add Tool
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  {stat.label}
                </p>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                >
                  <stat.icon className="h-3 w-3" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                    stat.up
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {stat.up ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" />
                  )}
                  {stat.delta}
                </span>
              </div>

              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:flex-nowrap">
                <div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
                  <Search size={15} className="shrink-0 text-slate-500" />
                  <input
                    placeholder="Search tools..."
                    className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <SelectFilter label="All Categories" />
                  <SelectFilter label="All Status" />
                  <SelectFilter label="All Plans" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-visible">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[34%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Tool
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Category
                </th>
                <th className="w-[22%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Usage
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Version
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[12%] border-b border-[#1a2238] pl-6 pr-5 py-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {tools.map((tool) => (
                <tr
                  key={tool.id}
                  className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${tool.iconTone}`}
                      >
                        <tool.icon className="h-4 w-4" strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {tool.name}
                          </div>
                          <span className="inline-flex rounded-full bg-violet-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-violet-200">
                            {tool.id}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          {tool.description}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] ${tool.categoryTone}`}
                    >
                      {tool.category}
                    </span>
                  </td>

                  <td className="px-3 py-3.5">
                    <div className="text-[12.5px] font-medium text-slate-100">
                      {tool.users}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-slate-500">
                      {tool.usersMeta}
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-[12px] text-slate-400">
                    {tool.version}
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${tool.statusTone}`}
                    >
                      {tool.status}
                    </span>
                  </td>

                  <td className="pl-6 pr-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
                        <Eye size={12.5} />
                      </button>

                      <div
                        className="relative"
                        ref={openMenuId === tool.id ? menuRef : null}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === tool.id ? null : tool.id,
                            )
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                        >
                          <MoreVertical size={12.5} />
                        </button>

                        {openMenuId === tool.id ? (
                          <div className="absolute right-0 top-9 z-50 w-40 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              View stats
                            </button>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Configure
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setConfirmAction({
                                  title: `Disable ${tool.name}?`,
                                  description:
                                    "Students will stop seeing this tool in the catalog, and active entry points should be blocked until it is enabled again.",
                                  confirmLabel: "Disable tool",
                                  tone: "danger",
                                });
                              }}
                              className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                            >
                              Disable tool
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-1">
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronLeft size={14} />
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]">
            1
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            2
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            3
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            4
          </button>
          <span className="px-1.5 text-[12px] text-slate-500">...</span>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            9
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <AdminConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel ?? "Confirm"}
        tone={confirmAction?.tone}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => setConfirmAction(null)}
      />
    </div>
  );
}
