import Link from "next/link";
import { ArrowRight } from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { marketingConfig } from "@/lib/marketing-config";

const faqSections = [
  {
    title: "Getting Started",
    items: [
      {
        question: "Is Studora free to use?",
        answer:
          "Yes. Students can start with the core experience for free and then move up later if they need stronger tool access or a deeper study workflow.",
      },
      {
        question: "Who is Studora built for?",
        answer:
          "Studora is built for students who want a calmer way to organize courses, resources, and revision without relying on too many separate apps.",
      },
      {
        question: "Can I use Studora on mobile?",
        answer:
          "Yes. The product is designed to stay usable on mobile screens for course browsing, revision tools, saved items, and general study flow.",
      },
    ],
  },
  {
    title: "Tools and Features",
    items: [
      {
        question: "What tools are included?",
        answer:
          "Studora includes note summarizing, flashcard generation, quiz generation, timetable planning, GPA tracking, and PDF-based study help.",
      },
      {
        question: "Are my courses and materials organized in one place?",
        answer:
          "That is the main goal. Courses, resources, saved items, downloads, and study workflows are structured inside one consistent student workspace.",
      },
      {
        question: "Do I need technical knowledge to use the tools?",
        answer:
          "No. The tools are designed to feel straightforward for everyday student use rather than technical or complex.",
      },
    ],
  },
  {
    title: "Plans and Support",
    items: [
      {
        question: "What changes when I upgrade?",
        answer:
          "Higher plans give students stronger access to study tools, more revision support, and better access to premium material and workflow benefits.",
      },
      {
        question: "How can I contact support?",
        answer:
          "You can use the contact page form to send product, support, pricing, or partnership questions directly to the Studora team.",
      },
      {
        question: "Can Studora work for schools or student communities?",
        answer:
          "Yes. If you want to explore a broader use case for a school, campus, or student group, the contact page is the right place to start.",
      },
    ],
  },
] as const;

export default function FaqsPage() {
  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="mx-auto max-w-[760px] text-center">
          <p className="inline-flex items-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
            FAQs
          </p>
          <h1 className="mt-4 text-[2.2rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[3rem]">
            Answers to the main questions students ask.
          </h1>
          <p className="mt-4 text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
            This page keeps the common questions in one place so students can
            understand the product quickly before getting started.
          </p>
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]">
          <div className="rounded-[22px] border border-[var(--student-border)] bg-white/84 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.05)]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
              Need help fast?
            </p>
            <h2 className="mt-3 text-[1.5rem] font-semibold tracking-[-0.05em] text-[var(--student-text)]">
              Start with these core answers.
            </h2>
            <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)]">
              Studora is built to feel clear and useful. The questions here
              cover the essentials around pricing, features, support, and
              student workflow.
            </p>

            <div className="mt-6 grid gap-3">
              {[
                "Free to start",
                "Built for mobile use",
                "Courses and resources in one place",
                "Support available through contact form",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)]/82 px-4 py-3 text-[14px] text-[var(--student-text-muted)]"
                >
                  {item}
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-4 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
              >
                Contact support
                <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
              </Link>
              <Link
                href={marketingConfig.waitlistEnabled ? marketingConfig.waitlistHref : "/pricing"}
                className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white px-4 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)]"
              >
                {marketingConfig.waitlistEnabled ? "Join waitlist" : "View pricing"}
              </Link>
            </div>
          </div>

          <div className="space-y-6">
            {faqSections.map((section) => (
              <section
                key={section.title}
                className="rounded-[22px] border border-[var(--student-border)] bg-white/88 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:p-6"
              >
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                  {section.title}
                </p>

                <div className="mt-5 space-y-4">
                  {section.items.map((item) => (
                    <article
                      key={item.question}
                      className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)]/78 px-4 py-4"
                    >
                      <h2 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)] sm:text-[16px]">
                        {item.question}
                      </h2>
                      <p className="mt-2 text-[13.5px] leading-6 text-[var(--student-text-muted)] sm:text-[14px]">
                        {item.answer}
                      </p>
                    </article>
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
