"use client";

import { useState } from "react";

const faqs = [
  {
    question: "Is Studora free to use?",
    answer:
      "Yes. Students can start with the core experience for free and then upgrade later if they need more advanced tools or expanded access.",
  },
  {
    question: "What tools are included?",
    answer:
      "Studora includes tools for note summarizing, flashcard generation, quiz generation, GPA tracking, timetable planning, and PDF-based study help.",
  },
  {
    question: "Can I use Studora on mobile?",
    answer:
      "Yes. The experience is designed to stay usable on mobile screens, especially for course browsing, quick revision, and study tools.",
  },
  {
    question: "Are my courses and materials organized in one place?",
    answer:
      "That is the main goal. Courses, resources, saved items, downloads, and study workflows are structured to live inside one consistent student workspace.",
  },
  {
    question: "Who is Studora built for?",
    answer:
      "Studora is built for students who want a calmer way to manage classes, materials, and revision without switching between too many separate apps.",
  },
] as const;

export default function LandingFaqs() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faqs" className="mt-16 scroll-mt-28 sm:mt-20">
      <div className="max-w-[720px]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
          FAQs
        </p>
        <h2 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.2rem]">
          Common questions, answered clearly.
        </h2>
        <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
          These are the main questions students usually ask before getting
          started.
        </p>
      </div>

      <div className="mt-7 space-y-3 sm:mt-8">
        {faqs.map((item, index) => {
          const isOpen = openIndex === index;

          return (
            <article
              key={item.question}
              className="rounded-[18px] border border-[var(--student-border)] bg-white/84 px-4 py-2 shadow-[0_10px_24px_rgba(15,23,42,0.04)] sm:px-5"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex w-full items-center justify-between gap-4 py-3 text-left"
                aria-expanded={isOpen}
              >
                <span className="text-[15px] font-semibold tracking-tight text-[var(--student-text)] sm:text-[16px]">
                  {item.question}
                </span>

                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-accent)]">
                  <span className="text-[18px] leading-none">{isOpen ? "-" : "+"}</span>
                </span>
              </button>

              {isOpen ? (
                <div className="border-t border-[var(--student-border)] pb-4 pt-3">
                  <p className="text-[13.5px] leading-6 text-[var(--student-text-muted)] sm:text-[14px]">
                    {item.answer}
                  </p>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
