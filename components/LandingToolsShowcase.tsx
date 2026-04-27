import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  CalendarDays,
  Calculator,
  ClipboardCheck,
  ClipboardPen,
  MessageSquareText,
  Sparkles,
} from "lucide-react";

import { marketingConfig } from "@/lib/marketing-config";

const toolCards = [
  {
    title: "Past Questions Solver",
    blurb: "Solve exam questions",
    icon: ClipboardCheck,
    tone:
      "bg-blue-500/10 text-blue-700 border-blue-500/10",
    className: "",
  },
  {
    title: "Assignment Analyzer",
    blurb: "Plan better answers",
    icon: ClipboardPen,
    tone:
      "bg-violet-500/10 text-violet-700 border-violet-500/10",
    className: "",
  },
  {
    title: "AI Note Summarizer",
    blurb: "Clean revision points",
    icon: Sparkles,
    tone:
      "bg-[linear-gradient(180deg,rgba(99,102,241,0.16)_0%,rgba(99,102,241,0.08)_100%)] text-[var(--student-accent)] border-[var(--student-accent)]/10",
    className:
      "left-1 top-8 w-[228px] rotate-[-8deg] sm:w-[244px] lg:left-3 lg:top-10",
  },
  {
    title: "Quiz Generator",
    blurb: "Practice in seconds",
    icon: ClipboardCheck,
    tone:
      "bg-violet-500/10 text-violet-700 border-violet-500/10",
    className:
      "right-3 top-2 w-[216px] rotate-[7deg] sm:w-[234px] lg:right-7 lg:top-4",
  },
  {
    title: "Flashcard Generator",
    blurb: "Turn notes into cards",
    icon: BookOpenText,
    tone:
      "bg-amber-500/10 text-amber-700 border-amber-500/10",
    className:
      "left-7 top-[154px] w-[246px] rotate-[4deg] sm:w-[266px] lg:left-12 lg:top-[170px]",
  },
  {
    title: "PDF Chat",
    blurb: "Ask your documents",
    icon: MessageSquareText,
    tone:
      "bg-sky-500/10 text-sky-700 border-sky-500/10",
    className:
      "right-1 top-[140px] w-[236px] rotate-[-6deg] sm:w-[256px] lg:right-1 lg:top-[162px]",
  },
  {
    title: "GPA Calculator",
    blurb: "Track your grades",
    icon: Calculator,
    tone:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/10",
    className:
      "left-3 bottom-[92px] w-[216px] rotate-[6deg] sm:w-[230px] lg:left-2 lg:bottom-[76px]",
  },
  {
    title: "Timetable Planner",
    blurb: "Plan classes clearly",
    icon: CalendarDays,
    tone:
      "bg-cyan-500/10 text-cyan-700 border-cyan-500/10",
    className:
      "right-5 bottom-5 w-[244px] rotate-[-4deg] sm:w-[264px] lg:right-8 lg:bottom-1",
  },
] as const;

export default function LandingToolsShowcase() {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-center lg:gap-16">
        <div className="max-w-[560px]">
          <div className="inline-flex items-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] sm:text-[11px]">
            Tools That Actually Help
          </div>

          <h2 className="mt-4 max-w-[11ch] text-[2rem] font-semibold leading-[0.98] tracking-[-0.06em] text-[var(--student-text)] sm:text-[2.7rem] lg:text-[3.2rem]">
            A smarter toolkit for daily study.
          </h2>

          <p className="mt-4 max-w-[52ch] text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
            Studora brings past-question solving, assignment planning, summaries,
            quizzes, flashcards, document chat, GPA tracking, and timetable planning
            into one calm system, so students can stay focused without jumping
            between disconnected apps.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href={marketingConfig.toolsHref}
              className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_14px_32px_rgba(99,102,241,0.25)] transition hover:translate-y-[-1px] hover:bg-[var(--student-accent-strong)]"
            >
              Explore all tools
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </Link>

            <Link
              href={`${marketingConfig.toolsHref}#past-questions-solver`}
              className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/86 px-5 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-white"
            >
              Start with past questions
            </Link>
          </div>
        </div>

        <div className="relative">
          <div className="absolute left-[8%] top-[10%] hidden h-28 w-28 rounded-full bg-[var(--student-accent)]/10 blur-3xl lg:block" />
          <div className="absolute bottom-[12%] right-[8%] hidden h-32 w-32 rounded-full bg-cyan-500/10 blur-3xl lg:block" />

          <div className="relative mx-auto grid max-w-[560px] grid-cols-2 gap-3 sm:gap-4">
            {toolCards.map((tool) => {
              const Icon = tool.icon;

              return (
                <article
                  key={tool.title}
                  className="rounded-[18px] border border-[var(--student-border)] bg-white/92 px-3 py-2.5 shadow-[0_14px_34px_rgba(15,23,42,0.065)] backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_46px_rgba(15,23,42,0.1)] sm:px-3.5 sm:py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border ${tool.tone}`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2.1} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[13.5px] font-semibold leading-4.5 tracking-tight text-[var(--student-text)] sm:text-[14px]">
                        {tool.title}
                      </h3>
                      <p className="mt-0.5 truncate text-[11.5px] leading-4 text-[var(--student-text-muted)]">
                        {tool.blurb}
                      </p>
                    </div>

                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[var(--student-border)] bg-white/80 text-[var(--student-text-muted)]">
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
