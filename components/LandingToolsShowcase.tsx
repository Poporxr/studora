import Link from "next/link";
import { ArrowRight, BookOpenText, CalendarDays, Calculator, ClipboardCheck, ClipboardPen, MessageSquareText, Sparkles } from "lucide-react";
import { marketingConfig } from "@/lib/marketing-config";

const toolCards = [
  { title: "Past questions solver", blurb: "Solve exam questions", icon: ClipboardCheck, tone: "bg-blue-50 text-blue-700" },
  { title: "AI note summarizer", blurb: "Clean revision points", icon: Sparkles, tone: "bg-violet-50 text-violet-700" },
  { title: "Assignment analyzer", blurb: "Plan better answers", icon: ClipboardPen, tone: "bg-violet-50 text-violet-700" },
  { title: "Flashcard generator", blurb: "Turn notes into cards", icon: BookOpenText, tone: "bg-green-50 text-green-700" },
  { title: "PDF chat", blurb: "Ask your documents", icon: MessageSquareText, tone: "bg-teal-50 text-teal-700" },
  { title: "GPA calculator", blurb: "Track your grades", icon: Calculator, tone: "bg-amber-50 text-amber-700" },
  { title: "Quiz generator", blurb: "Practice in seconds", icon: ClipboardCheck, tone: "bg-violet-50 text-violet-700" },
  { title: "Timetable planner", blurb: "Plan classes clearly", icon: CalendarDays, tone: "bg-cyan-50 text-cyan-700" },
] as const;

export default function LandingToolsShowcase() {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-14">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)] mb-3">
            Study tools included
          </p>
          <h2 className="text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem] mb-3">
            Tools for what happens after you find a resource.
          </h2>
          <p className="text-[14px] leading-7 text-[var(--student-text-muted)] mb-7 max-w-[48ch]">
            Once a student finds a note or past question, Studora supports the next step: summaries, flashcards, quizzes, PDF chat, GPA tracking, and timetable planning.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link href={marketingConfig.toolsHref} className="inline-flex items-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]">
              Explore all tools <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
            <Link href={`${marketingConfig.toolsHref}#past-questions-solver`} className="inline-flex items-center rounded-[11px] border border-[var(--student-border)] bg-white/86 px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-white">
              Start with past questions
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