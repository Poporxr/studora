import { CalendarDays, FolderKanban, Sparkles } from "lucide-react";

const helpItems = [
  {
    title: "Organize your courses",
    description:
      "Keep course pages, materials, and study progress in one clear workspace.",
    icon: FolderKanban,
    tone: "bg-cyan-500/10 text-cyan-700",
  },
  {
    title: "Study with built-in tools",
    description:
      "Generate summaries, flashcards, and quizzes without leaving your flow.",
    icon: Sparkles,
    tone: "bg-[var(--student-accent-soft)] text-[var(--student-accent)]",
  },
  {
    title: "Stay on track weekly",
    description:
      "Use timetable planning and updates to keep your study routine steady.",
    icon: CalendarDays,
    tone: "bg-emerald-500/10 text-emerald-700",
  },
] as const;

export default function LandingHowItHelps() {
  return (
    <section id="about" className="mt-16 scroll-mt-28 sm:mt-20">
      <div className="max-w-[640px]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
          How Studora Helps
        </p>
        <h2 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.2rem]">
          Clear enough for daily use.
        </h2>
        <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
          Studora keeps the core student workflow simple: organize what you are
          taking, study with useful tools, and keep your week under control.
        </p>
      </div>

      <div className="mt-7 grid gap-3 sm:mt-8 sm:gap-4 md:grid-cols-3">
        {helpItems.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.title}
              className="rounded-[18px] border border-[var(--student-border)] bg-white/82 px-4 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-[12px] ${item.tone}`}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={2.1} />
              </div>

              <h3 className="mt-4 text-[16px] font-semibold tracking-tight text-[var(--student-text)]">
                {item.title}
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-[var(--student-text-muted)]">
                {item.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
