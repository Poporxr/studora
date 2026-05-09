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
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        </button>
        <div className="min-w-0 text-center">
          <h1 className="truncate text-[17px] font-bold text-slate-950">
            Assignment Result
          </h1>
          <p className="mt-0.5 max-w-[18rem] truncate text-[12px] text-slate-400">
            {analysis.title}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Bookmark result"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <Bookmark className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label="Share result"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 rounded-[18px] border border-[#e2e8f0] bg-white p-2 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        {summary.map((item) => (
          <div key={item.label} className="rounded-[13px] bg-slate-50 px-3 py-2.5">
            <p className="text-[11px] font-medium text-slate-400">{item.label}</p>
            <p className="mt-1 truncate text-[13px] font-bold text-slate-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-[#e2e8f0] no-scrollbar">
        {resultTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`shrink-0 border-b-2 px-3 py-3 text-[13px] font-semibold transition sm:px-4 sm:text-[14px] ${
              activeTab === tab.id
                ? "border-[var(--student-accent)] text-[var(--student-accent)]"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "outline" ? (
        <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:p-5">
          <div className="mb-4">
            <h2 className="text-[17px] font-bold text-slate-950">
              Assignment Breakdown
            </h2>
            <p className="mt-2 text-[14px] leading-6 text-slate-600">
              Here is a structured outline to help you organize the assignment
              before writing the full content.
            </p>
          </div>

          <div className="space-y-2.5">
            {analysis.sections.map((section, index) => (
              <button
                key={section.title}
                type="button"
                className="flex w-full items-center gap-3 rounded-[14px] border border-transparent bg-[linear-gradient(90deg,#f5f3ff_0%,#f8fafc_100%)] px-3 py-3 text-left transition hover:border-[var(--student-accent-border)]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-violet-100 text-[13px] font-bold text-violet-700">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-slate-900">
                    {section.title}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-slate-500">
                    Suggested share: {section.wordShare}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" strokeWidth={2} />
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
              className="rounded-[20px] border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_14px_rgba(15,23,42,0.05)]"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[13px] font-bold text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  {index + 1}
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-slate-950">
                    {section.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-6 text-slate-600">
                    {section.purpose}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {activeTab === "keyPoints" ? (
        <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <ListChecks className="h-5 w-5 text-[var(--student-accent)]" strokeWidth={2} />
            <h2 className="text-[17px] font-bold text-slate-950">
              How It Should Be Done
            </h2>
          </div>

          <div className="space-y-3">
            {analysis.keyPoints.map((point, index) => (
              <div key={point} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[12px] font-bold text-emerald-600 ring-1 ring-emerald-100">
                  {index + 1}
                </span>
                <p className="text-[14px] leading-6 text-slate-600">{point}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "references" ? (
        <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <BookOpenCheck className="h-5 w-5 text-[var(--student-accent)]" strokeWidth={2} />
            <h2 className="text-[17px] font-bold text-slate-950">
              Reference Direction
            </h2>
          </div>

          <div className="space-y-2.5">
            {analysis.references.map((reference) => (
              <div
                key={reference}
                className="rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-3.5 py-3 text-[14px] font-medium text-slate-700"
              >
                {reference}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-[22px] border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_14px_rgba(15,23,42,0.05)] sm:p-5">
        <h2 className="text-[16px] font-bold text-slate-950">
          Introduction Preview
        </h2>
        <p className="mt-2 text-[14px] leading-7 text-slate-600">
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
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] border border-[var(--student-accent-border)] bg-white px-3 py-3 text-[13px] font-semibold text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)] sm:text-[14px]"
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
