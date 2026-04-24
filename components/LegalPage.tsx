import Link from "next/link";
import { ArrowRight, Clock3, FileText, ShieldCheck } from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";

type LegalPageSection = {
  title: string;
  body: readonly string[];
};

type LegalPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  updatedLabel: string;
  highlights: readonly string[];
  sections: readonly LegalPageSection[];
};

export default function LegalPage({
  eyebrow,
  title,
  description,
  updatedLabel,
  highlights,
  sections,
}: LegalPageProps) {
  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-6 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-start">
          <div className="lg:sticky lg:top-24">
            <p className="inline-flex items-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              {eyebrow}
            </p>
            <h1 className="mt-4 max-w-[14ch] text-[2.1rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[2.8rem]">
              {title}
            </h1>
            <p className="mt-4 max-w-[38rem] text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
              {description}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              <div className="rounded-[18px] border border-[var(--student-border)] bg-white/86 p-4 shadow-[0_12px_28px_rgba(15,23,42,0.04)]">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                  <Clock3 className="h-4.5 w-4.5" strokeWidth={2.1} />
                </span>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                  Last Updated
                </p>
                <p className="mt-1 text-[14px] text-[var(--student-text-muted)]">
                  {updatedLabel}
                </p>
              </div>

              <div className="rounded-[18px] border border-[var(--student-border)] bg-white/86 p-4 shadow-[0_12px_28px_rgba(15,23,42,0.04)]">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-cyan-500/10 text-cyan-700">
                  <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2.1} />
                </span>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                  Applies To
                </p>
                <p className="mt-1 text-[14px] text-[var(--student-text-muted)]">
                  Public website and student product experience
                </p>
              </div>

              <div className="rounded-[18px] border border-[var(--student-border)] bg-white/86 p-4 shadow-[0_12px_28px_rgba(15,23,42,0.04)]">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-emerald-500/10 text-emerald-700">
                  <FileText className="h-4.5 w-4.5" strokeWidth={2.1} />
                </span>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                  Questions
                </p>
                <Link
                  href="/contact"
                  className="mt-1 inline-flex items-center gap-1 text-[14px] font-medium text-[var(--student-text-muted)] transition hover:text-[var(--student-text)]"
                >
                  Contact Studora
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </Link>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <section className="rounded-[24px] border border-[var(--student-border)] bg-white/88 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
                Quick Summary
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {highlights.map((item) => (
                  <div
                    key={item}
                    className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)]/82 px-4 py-4 text-[14px] leading-7 text-[var(--student-text-muted)]"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </section>

            {sections.map((section) => (
              <section
                key={section.title}
                className="rounded-[24px] border border-[var(--student-border)] bg-white/90 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:p-6"
              >
                <h2 className="text-[1.1rem] font-semibold tracking-tight text-[var(--student-text)] sm:text-[1.2rem]">
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4">
                  {section.body.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
