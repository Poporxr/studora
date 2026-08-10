import Link from "next/link";
import { ArrowRight, Bookmark, Globe2, MessageCircle, School } from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { getPrimaryCta, marketingConfig } from "@/lib/marketing-config";

const faqSections = [
  {
    title: "Resources",
    items: [
      {
        question: "Is Studora mainly for tools or resources?",
        answer:
          "Studora is resource-first. The main experience is discovering, uploading, discussing, saving, previewing, and downloading useful academic materials.",
      },
      {
        question: "What kind of resources can students find?",
        answer:
          "Students can find lecture notes, past questions, handouts, lab guides, PDFs, course materials, and other uploads that help with study.",
      },
      {
        question: "Can I see resources from other universities?",
        answer:
          "Yes. Studora supports resources from your university and an across-universities feed for useful materials from other Nigerian schools.",
      },
    ],
  },
  {
    title: "Accounts",
    items: [
      {
        question: "How does Studora personalize my feed?",
        answer:
          "Onboarding asks for your faculty, department, level, and semester so the app can prioritize resources that match your academic context.",
      },
      {
        question: "What are uploader profiles for?",
        answer:
          "Profiles help students understand who shared a material, see upload history, view activity, and follow useful contributors or departments.",
      },
      {
        question: "Can I use Studora on mobile?",
        answer:
          "Yes. The feed, posts, comments, profiles, previews, and quick actions are designed to remain usable on mobile screens.",
      },
    ],
  },
  {
    title: "Tools",
    items: [
      {
        question: "Where do study tools fit?",
        answer:
          "Sage supports the AI study work after resource discovery. Students can ask questions, summarize notes, create practice questions, and use document context from one assistant, while GPA and timetable stay as simple utilities.",
      },
      {
        question: "Do saved sessions and history matter?",
        answer:
          "Yes. Useful outputs should stay reusable, so Studora is designed around saved sessions, history, and study continuity.",
      },
      {
        question: "Is Studora free to start?",
        answer:
          "Yes. Students can start with the core experience and upgrade later if they need deeper access or expanded study support.",
      },
    ],
  },
] as const;

const quickFacts = [
  { label: "Resource-first experience", icon: Bookmark },
  { label: "Across Nigerian universities", icon: Globe2 },
  { label: "Profiles and discussions", icon: MessageCircle },
  { label: "Personalized by school", icon: School },
] as const;

export default function FaqsPage() {
  const primaryCta = getPrimaryCta();

  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-12 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:items-start lg:gap-16">
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              FAQs
            </p>
            <h1 className="text-[2.6rem] font-semibold leading-[1.02] tracking-normal text-[var(--student-text)] sm:text-[3.35rem] lg:text-[3.8rem]">
              Clear answers about Studora.
            </h1>
            <p className="mt-5 max-w-[62ch] text-[15px] leading-8 text-[var(--student-text-muted)] sm:text-[16px]">
              Questions about resources, university coverage, onboarding,
              profiles, and how study tools fit into the app.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href={primaryCta.href}
                className="inline-flex items-center justify-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]"
              >
                {primaryCta.label}
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-[11px] border border-[var(--student-border)] bg-white/86 px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-white"
              >
                Contact support
              </Link>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {quickFacts.map((fact) => {
              const Icon = fact.icon;

              return (
                <div
                  key={fact.label}
                  className="flex items-center gap-2.5 rounded-[12px] border border-[var(--student-border)] bg-white/80 px-3 py-2.5"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <p className="text-[12.5px] font-medium text-[var(--student-text)]">
                    {fact.label}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:items-start lg:gap-14 sm:mt-20">
          <aside className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4 lg:sticky lg:top-24">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              Start here
            </p>
            <h2 className="text-[1.35rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)]">
              Most questions come back to resources.
            </h2>
            <p className="mt-3 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Studora helps students find academic materials first, then use
              comments, saves, previews, downloads, profiles, and tools to study
              from them properly.
            </p>

            <div className="mt-5 grid gap-2">
              {[...faqSections.map((section) => section.title), "Support"].map((item) => (
                <div
                  key={item}
                  className="rounded-[10px] border border-[var(--student-border)] bg-white/70 px-3 py-2 text-[12.5px] font-medium text-[var(--student-text-muted)]"
                >
                  {item}
                </div>
              ))}
            </div>
          </aside>

          <div className="grid gap-2.5">
            {faqSections.map((section) => (
              <section
                key={section.title}
                className="overflow-hidden rounded-[14px] border border-[var(--student-border)] bg-white/80"
              >
                <div className="border-b border-[var(--student-border)] px-4 py-3">
                  <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
                    {section.title}
                  </p>
                </div>

                <div className="divide-y divide-[var(--student-border)]">
                  {section.items.map((item) => (
                    <article key={item.question} className="px-4 py-3.5">
                      <h2 className="text-[13.5px] font-medium leading-6 text-[var(--student-text)]">
                        {item.question}
                      </h2>
                      <p className="mt-1.5 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                        {item.answer}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            ))}

            <section className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
                Still unsure?
              </p>
              <h2 className="mt-2 text-[1.35rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)]">
                Send a message and explain what you need.
              </h2>
              <p className="mt-2 max-w-[58ch] text-[13px] leading-6 text-[var(--student-text-muted)]">
                Use the contact page for support, school/community questions,
                resource coverage, partnerships, or feedback.
              </p>
              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]"
                >
                  Contact us
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </Link>
                <Link
                  href={marketingConfig.waitlistEnabled ? marketingConfig.waitlistHref : "/#resources"}
                  className="inline-flex items-center justify-center rounded-[11px] border border-[var(--student-border)] bg-white/86 px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-white"
                >
                  {marketingConfig.waitlistEnabled ? "Join waitlist" : "Explore resources"}
                </Link>
              </div>
            </section>
          </div>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
