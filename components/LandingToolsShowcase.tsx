import Link from "next/link";
import { ArrowRight, CalendarDays, Calculator, MessageSquareText } from "lucide-react";
import { marketingConfig } from "@/lib/marketing-config";

const toolCards = [
  { title: "Sage", blurb: "Ask notes, posts, and bookmarks", icon: MessageSquareText, tone: "bg-teal-50 text-teal-700" },
  { title: "GPA calculator", blurb: "Track your grades", icon: Calculator, tone: "bg-amber-50 text-amber-700" },
  { title: "Timetable planner", blurb: "Plan classes clearly", icon: CalendarDays, tone: "bg-cyan-50 text-cyan-700" },
] as const;

export default function LandingToolsShowcase() {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-14">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)] mb-3">
            Sage and study utilities
          </p>
          <h2 className="text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem] mb-3">
            One AI assistant, fewer confusing choices.
          </h2>
          <p className="text-[14px] leading-7 text-[var(--student-text-muted)] mb-7 max-w-[48ch]">
            Once a student finds a note or post, Sage handles the AI study work while GPA tracking and timetable planning stay as simple academic utilities.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link href={marketingConfig.toolsHref} className="inline-flex items-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]">
              Explore Sage <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
            <Link href={`${marketingConfig.toolsHref}#sage`} className="inline-flex items-center rounded-[11px] border border-[var(--student-border)] bg-white/86 px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-white">
              Start with Sage
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {toolCards.map((tool) => {
            const Icon = tool.icon;
            return (
              <article key={tool.title} className="flex items-center gap-2.5 rounded-[12px] border border-[var(--student-border)] bg-white/80 px-3 py-2.5">
                <div className={`h-8 w-8 shrink-0 flex items-center justify-center rounded-[9px] ${tool.tone}`}>
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-[var(--student-text)] leading-tight truncate">{tool.title}</p>
                  <p className="text-[11px] text-[var(--student-text-muted)] truncate">{tool.blurb}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
