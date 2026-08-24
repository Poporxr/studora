"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

const faqs = [
  {
    question: "Is Studora free to use?",
    answer:
      "Yes. Students can start with the core experience for free and then upgrade later if they need more Sage access, document context, saved history, or expanded study support.",
  },
  {
    question: "Is Studora mainly for Sage or resources?",
    answer:
      "Studora is centered on academic resources. Sage supports the study work after students find, upload, discuss, save, preview, or download useful materials.",
  },
  {
    question: "Can I see resources from other universities?",
    answer:
      "Yes. The student feed supports resources from your university and an across-universities view for relevant materials from other Nigerian schools.",
  },
  {
    question: "Can I use Studora on mobile?",
    answer:
      "Yes. The feed, posts, comments, profile pages, resource previews, and quick actions are designed to stay usable on mobile screens.",
  },
  {
    question: "How does Studora personalize my feed?",
    answer:
      "Onboarding asks for your faculty, department, level, and semester so the app can prioritize relevant resources and academic updates.",
  },
  {
    question: "Who is Studora built for?",
    answer:
      "Studora is built for Nigerian students who want a better way to discover school materials, follow useful contributors, and study from resources shared across campuses.",
  },
] as const;

export default function LandingFaqs() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faqs" className="mt-16 scroll-mt-28 sm:mt-20">
      <div className="grid gap-10 lg:items-start lg:gap-14">
        <div>
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
            FAQs
          </p>
          <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
            Questions students ask before joining.
          </h2>
          <p className="max-w-[44ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
            Short answers about resources, university coverage, onboarding, and
            the role of Sage inside Studora.
          </p>
        </div>

        <div className="overflow-hidden rounded-[14px] border border-[var(--student-border)] bg-white/80 divide-y divide-[var(--student-border)]">
          {faqs.map((item, index) => {
            const isOpen = openIndex === index;
            const Icon = isOpen ? Minus : Plus;

            return (
              <article
                key={item.question}
                className="px-4 py-3"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="flex w-full items-center justify-between gap-4 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="text-[13.5px] font-medium leading-6 text-[var(--student-text)]">
                    {item.question}
                  </span>

                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                    <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </span>
                </button>

                {isOpen ? (
                  <p className="mt-2 max-w-[62ch] text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                    {item.answer}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
