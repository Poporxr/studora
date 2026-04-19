import {
  Search,
  SlidersHorizontal,
  Lock,
  ChevronRight,
  Sparkles,
  Calculator,
  BookOpenText,
  ClipboardCheck,
  MessageSquareText,
  ChartPie,
} from "lucide-react";

import { DefaultImage } from "../_components/default-image";
import { StudentNotificationsTrigger } from "../_components/student-notifications";
import { StudentSectionHeader } from "../_components/student-section-header";

const quickPicks = [
  {
    label: "GPA Calculator",
    sub: "Calculate instantly",
    color: "bg-[linear-gradient(180deg,#d1fae5_0%,#a7f3d0_100%)]",
    iconColor: "text-emerald-600",
    icon: Calculator,
  },
  {
    label: "AI Summarizer",
    sub: "Summarize notes",
    color: "bg-[linear-gradient(180deg,#ede9fe_0%,#ddd6fe_100%)]",
    iconColor: "text-violet-600",
    icon: Sparkles,
  },
  {
    label: "Flashcards",
    sub: "Study with cards",
    color: "bg-[linear-gradient(180deg,#ffedd5_0%,#fed7aa_100%)]",
    iconColor: "text-orange-500",
    icon: BookOpenText,
  },
  {
    label: "Past Questions",
    sub: "Practice & excel",
    color: "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)]",
    iconColor: "text-blue-600",
    icon: ClipboardCheck,
  },
];

const toolFilters = ["All", "Academic", "AI Tools", "Study", "Planner"];

const allTools = [
  {
    name: "GPA Calculator",
    desc: "Track your grades",
    tier: "free" as const,
    accent: "bg-[linear-gradient(180deg,#d1fae5_0%,#a7f3d0_100%)]",
    iconColor: "text-emerald-600",
    border: "border-emerald-100",
    icon: Calculator,
  },
  {
    name: "AI Note Summarizer",
    desc: "Summarize any text",
    tier: "pro" as const,
    accent: "bg-[linear-gradient(180deg,#ede9fe_0%,#ddd6fe_100%)]",
    iconColor: "text-violet-600",
    border: "border-violet-100",
    icon: Sparkles,
  },
  {
    name: "PDF Chat",
    desc: "Chat with your PDFs",
    tier: "pro" as const,
    accent: "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)]",
    iconColor: "text-blue-600",
    border: "border-blue-100",
    icon: MessageSquareText,
  },
  {
    name: "Flashcard Generator",
    desc: "Turn notes into cards",
    tier: "free" as const,
    accent: "bg-[linear-gradient(180deg,#ffedd5_0%,#fed7aa_100%)]",
    iconColor: "text-orange-500",
    border: "border-orange-100",
    icon: BookOpenText,
  },
  {
    name: "CGPA Tracker",
    desc: "Visualize your progress",
    tier: "free" as const,
    accent: "bg-[linear-gradient(180deg,#ccfbf1_0%,#99f6e4_100%)]",
    iconColor: "text-teal-600",
    border: "border-teal-100",
    icon: ChartPie,
  },
  {
    name: "Quiz Generator",
    desc: "Generate practice tests",
    tier: "pro" as const,
    accent: "bg-[linear-gradient(180deg,#e0e7ff_0%,#c7d2fe_100%)]",
    iconColor: "text-indigo-600",
    border: "border-indigo-100",
    icon: ClipboardCheck,
  },
];

function TierBadge({ tier }: { tier: "free" | "pro" }) {
  if (tier === "free") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-700 ring-1 ring-emerald-200">
        Free
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-indigo-600 ring-1 ring-indigo-200">
      <Lock className="h-2.5 w-2.5" strokeWidth={2.5} />
      Pro
    </span>
  );
}

function QuickPickCard({ tool }: { tool: (typeof quickPicks)[0] }) {
  const Icon = tool.icon;

  return (
    <button
      type="button"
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
    </button>
  );
}

function ToolCard({ tool }: { tool: (typeof allTools)[0] }) {
  const Icon = tool.icon;

  return (
    <article className="flex flex-col gap-3 rounded-[22px] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition hover:border-indigo-100">
      <div className="flex items-start justify-between gap-2">
        <TierBadge tier={tool.tier} />
        <div
          className={`flex h-[42px] w-[42px] items-center justify-center rounded-[13px] border ${tool.border} ${tool.accent}`}
        >
          <Icon className={`h-[19px] w-[19px] ${tool.iconColor}`} strokeWidth={2} />
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-slate-900">
            {tool.name}
          </h3>
          <p className="mt-1 text-[13px] text-slate-500">{tool.desc}</p>
        </div>

        <button
          type="button"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-slate-50 text-slate-400 transition hover:border-indigo-200 hover:text-indigo-600"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </div>
    </article>
  );
}

export default function ToolsPage() {
  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      {/* Mobile header */}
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

      {/* Quick Picks */}
      <section className="space-y-4">
        <StudentSectionHeader title="Quick Picks" href="/tools" />

        <div className="grid grid-cols-4 gap-3">
          {quickPicks.map((tool) => (
            <QuickPickCard key={tool.label} tool={tool} />
          ))}
        </div>
      </section>

      {/* All Tools */}
      <section className="space-y-4">
        <h2 className="text-[18px] font-semibold tracking-tight text-slate-950">
          All Tools
        </h2>

        {/* Category filters — same style as courses page */}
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
            <ToolCard key={tool.name} tool={tool} />
          ))}
        </div>
      </section>

      {/* Pro Banner */}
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
