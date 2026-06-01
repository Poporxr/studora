"use client";

import { useMemo } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookOpenCheck,
  ChevronRight,
  Lightbulb,
  ListChecks,
  PenLine,
  Share2,
  Sparkles,
} from "lucide-react";
import { resultTabs } from "./student-assignment-analyzer-constants";
import type { AssignmentAnalysis, ResultTab } from "./student-assignment-analyzer-types";

export function AssignmentResultView({
  analysis,
  activeTab,
  onTabChange,
  onBack,
  onReset,
}: {
  analysis: AssignmentAnalysis;
  activeTab: ResultTab;
  onTabChange: (tab: ResultTab) => void;
  onBack: () => void;
  onReset: () => void;
}) {
  const summary = useMemo(
    () => [
      { label: "Course", value: analysis.courseCode },
      { label: "Length", value: analysis.wordCount },
      { label: "Tone", value: analysis.tone },
    ],
    [analysis],
  );

  return (
    <div className="space-y-4 pb-6 pt-1">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to analyzer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        </button>
        <div className="min-w-0 text-center">
          <h1 className="truncate text-[17px] font-bold text-[var(--student-text)]">
            Assignment Result
          </h1>
          <p className="mt-0.5 max-w-[18rem] truncate text-[12px] text-[var(--student-text-muted)]">
            {analysis.title}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Bookmark result"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <Bookmark className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label="Share result"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] p-2 shadow-[var(--student-shadow)]">
        {summary.map((item) => (
          <div key={item.label} className="rounded-[13px] bg-[var(--student-surface-alt)] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[var(--student-text-muted)]">{item.label}</p>
            <p className="mt-1 truncate text-[13px] font-bold text-[var(--student-text)]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {analysis.feedback ? (
        <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] p-4 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent)] text-white">
              <Sparkles className="h-5 w-5" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[16px] font-bold text-[var(--student-text)]">
                What This Assignment Needs
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-[var(--student-text)]">
                {analysis.feedback}
              </p>
              {analysis.estimatedGrade ? (
                <span className="mt-3 inline-flex rounded-full border border-[var(--student-accent-border)] bg-[var(--student-surface)] px-3 py-1 text-[12px] font-semibold text-[var(--student-accent)]">
                  Target level: {analysis.estimatedGrade}
                </span>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {analysis.strengths?.length || analysis.improvements?.length ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {analysis.strengths?.length ? (
            <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 shadow-[0_4px_14px_rgba(15,23,42,0.04)] dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
              <h2 className="text-[14px] font-bold">Strong direction</h2>
              <ul className="mt-3 space-y-2">
                {analysis.strengths.map((item) => (
                  <li key={item} className="text-[12.5px] leading-5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {analysis.improvements?.length ? (
            <div className="rounded-[20px] border border-amber-200 bg-amber-50 p-4 text-amber-800 shadow-[0_4px_14px_rgba(15,23,42,0.04)] dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
              <h2 className="text-[14px] font-bold">Watch before writing</h2>
              <ul className="mt-3 space-y-2">
                {analysis.improvements.map((item) => (
                  <li key={item} className="text-[12.5px] leading-5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {analysis.questionAnalyses?.length ? (
        <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] sm:p-5">
          <div className="mb-4">
            <h2 className="text-[16px] font-bold text-[var(--student-text)]">
              Question-by-Question Guidance
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
              This paste looks like multiple questions, so each one gets a separate focus.
            </p>
          </div>

          <div className="space-y-3">
            {analysis.questionAnalyses.map((item) => (
              <article
                key={`${item.label}-${item.focus}`}
                className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[14px] font-bold text-[var(--student-text)]">
                    {item.label}
                  </h3>
                  <span className="rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                    Separate
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                  <span className="font-semibold text-[var(--student-text)]">Focus: </span>
                  {item.focus}
                </p>
                <p className="mt-2 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                  <span className="font-semibold text-[var(--student-text)]">Approach: </span>
                  {item.approach}
                </p>
                <p className="mt-2 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                  <span className="font-semibold text-[var(--student-text)]">Watch: </span>
                  {item.watchOut}
                </p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <div className="flex gap-2 overflow-x-auto border-b border-[var(--student-border)] no-scrollbar">
        {resultTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`shrink-0 border-b-2 px-3 py-3 text-[13px] font-semibold transition sm:px-4 sm:text-[14px] ${
              activeTab === tab.id
                ? "border-[var(--student-accent)] text-[var(--student-accent)]"
                : "border-transparent text-[var(--student-text-muted)] hover:text-[var(--student-text)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "outline" ? (
        <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] sm:p-5">
          <div className="mb-4">
            <h2 className="text-[17px] font-bold text-[var(--student-text)]">
              Assignment Breakdown
            </h2>
            <p className="mt-2 text-[14px] leading-6 text-[var(--student-text-muted)]">
              Here is a structured outline to help you organize the assignment
              before writing the full content.
            </p>
          </div>

          <div className="space-y-2.5">
            {analysis.sections.map((section, index) => (
              <button
                key={section.title}
                type="button"
                  className="flex w-full items-center gap-3 rounded-[14px] border border-transparent bg-[linear-gradient(90deg,var(--student-accent-soft)_0%,var(--student-surface-alt)_100%)] px-3 py-3 text-left transition hover:border-[var(--student-accent-border)]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-violet-100 text-[13px] font-bold text-violet-700">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-[var(--student-text)]">
                    {section.title}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-[var(--student-text-muted)]">
                    Suggested share: {section.wordShare}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-[var(--student-text-muted)]" strokeWidth={2} />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "structure" ? (
        <section className="space-y-3">
          {analysis.sections.map((section, index) => (
            <div
              key={section.title}
              className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)]"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[13px] font-bold text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  {index + 1}
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-[var(--student-text)]">
                    {section.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-6 text-[var(--student-text-muted)]">
                    {section.purpose}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {activeTab === "keyPoints" ? (
        <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] sm:p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <ListChecks className="h-5 w-5 text-[var(--student-accent)]" strokeWidth={2} />
            <h2 className="text-[17px] font-bold text-[var(--student-text)]">
              How It Should Be Done
            </h2>
          </div>

          <div className="space-y-3">
            {analysis.keyPoints.map((point, index) => (
              <div key={point} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[12px] font-bold text-emerald-600 ring-1 ring-emerald-100">
                  {index + 1}
                </span>
                <p className="text-[14px] leading-6 text-[var(--student-text-muted)]">{point}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "references" ? (
        <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] sm:p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <BookOpenCheck className="h-5 w-5 text-[var(--student-accent)]" strokeWidth={2} />
            <h2 className="text-[17px] font-bold text-[var(--student-text)]">
              Reference Direction
            </h2>
          </div>

          <div className="space-y-2.5">
            {analysis.references.map((reference) => (
              <div
                key={reference}
                className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3.5 py-3 text-[14px] font-medium text-[var(--student-text)]"
              >
                {reference}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] sm:p-5">
        <h2 className="text-[16px] font-bold text-[var(--student-text)]">
          Introduction Preview
        </h2>
        <p className="mt-2 text-[14px] leading-7 text-[var(--student-text-muted)]">
          {analysis.openingPreview}
        </p>
      </section>

      <div className="rounded-[20px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-4 py-3">
        <div className="flex items-start gap-3">
          <Lightbulb className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--student-accent)]" />
          <p className="text-[13px] leading-6 text-[var(--student-text)]">
            Tip: Use the outline as your skeleton, then expand each section into
            paragraphs with definitions, evidence, examples, and citations.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] border border-[var(--student-accent-border)] bg-[var(--student-surface)] px-3 py-3 text-[13px] font-semibold text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)] sm:text-[14px]"
        >
          <PenLine className="h-4 w-4" strokeWidth={2} />
          Edit Brief
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-3 py-3 text-[13px] font-semibold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)] sm:text-[14px]"
        >
          <Sparkles className="h-4 w-4" strokeWidth={2} />
          New Analysis
        </button>
      </div>
    </div>
  );
}
