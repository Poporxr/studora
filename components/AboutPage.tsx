import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  FolderKanban,
  Sparkles,
} from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { marketingConfig } from "@/lib/marketing-config";

const pillars = [
  {
    title: "Unified academic workspace",
    description:
      "Studora brings courses, notes, resources, deadlines, and study tools into one refined system so students no longer depend on scattered apps and disconnected folders.",
    icon: FolderKanban,
    tone: "bg-cyan-500/10 text-cyan-700",
  },
  {
    title: "Intelligent student tools",
    description:
      "From summaries and quizzes to flashcards, planning, and progress support, every tool is built around real student needs and everyday academic use.",
    icon: Sparkles,
    tone: "bg-[var(--student-accent-soft)] text-[var(--student-accent)]",
  },
  {
    title: "Clearer planning, calmer execution",
    description:
      "Studora helps students stay ahead with less stress by making weekly planning, task visibility, and revision flow feel simple and focused.",
    icon: CalendarDays,
    tone: "bg-emerald-500/10 text-emerald-700",
  },
] as const;

const principles = [
  "Keep the student experience effortless enough for daily reliance",
  "Build tools that feel native, connected, and premium",
  "Design for real academic life, not generic productivity culture",
] as const;

export default function AboutPage() {
  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          <div className="max-w-[36rem]">
            <p className="inline-flex items-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              About Studora
            </p>

            <h1 className="mt-4 text-[1.8rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[2rem]">
              Built for modern students who want structure, clarity, and better results.
            </h1>

            <p className="mt-4 text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
              Studora is a premium student workspace designed to simplify academic life.
              Instead of juggling multiple apps for notes, planning, materials,
              and study sessions, students get one connected environment built
              specifically for how university life actually works.
            </p>

            <p className="mt-4 text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
              We believe student software should feel purposeful, elegant, and
              genuinely useful. That means faster access to resources, smarter
              study support, better organization, and a calmer way to stay on top
              of coursework.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href={
                  marketingConfig.waitlistEnabled
                    ? marketingConfig.waitlistHref
                    : "/pricing"
                }
                className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
              >
                {marketingConfig.waitlistEnabled
                  ? "Join waitlist"
                  : "View pricing"}
                <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
              </Link>

              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/88 px-5 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-white"
              >
                Contact us
              </Link>
            </div>
          </div>

          <div className="rounded-[24px] border border-[var(--student-border)] bg-white/90 p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)] sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              What We Focus On
            </p>

            <div className="mt-5 grid gap-3">
              {principles.map((item, index) => (
                <div
                  key={item}
                  className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)]/80 px-4 py-4"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                    0{index + 1}
                  </p>

                  <p className="mt-2 text-[14px] leading-7 text-[var(--student-text-muted)]">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-3">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;

            return (
              <article
                key={pillar.title}
                className="rounded-[22px] border border-[var(--student-border)] bg-white/86 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.05)]"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-[14px] ${pillar.tone}`}
                >
                  <Icon className="h-4.5 w-4.5" strokeWidth={2.1} />
                </div>

                <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-[var(--student-text)]">
                  {pillar.title}
                </h2>

                <p className="mt-2 text-[14px] leading-7 text-[var(--student-text-muted)]">
                  {pillar.description}
                </p>
              </article>
            );
          })}
        </section>

        <section className="mt-10 rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,rgba(99,102,241,0.1)_0%,rgba(255,255,255,0.92)_100%)] px-5 py-7 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:px-7 sm:py-8">
          <div className="max-w-[780px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Why It Matters
            </p>

            <h2 className="mt-3 text-[1.4rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[1.8rem]">
              Students already carry enough pressure. Their tools should create momentum, not friction.
            </h2>

            <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
              Studora exists to give students a smarter digital foundation for
              studying, planning, and progressing—through a cleaner experience,
              stronger organization, and tools that truly support academic success.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}