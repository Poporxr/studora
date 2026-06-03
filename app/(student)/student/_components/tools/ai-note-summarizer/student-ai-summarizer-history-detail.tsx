import Link from "next/link";
import {
  Bookmark,
  Copy,
  FileText,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import type { StudentAiSummaryHistoryItem } from "./student-ai-summarizer-history-data";
import { StudentCourseStatChip } from "../../student-course-stat-chip";
import { StudentBackButton } from "../../student-back-button";

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
      <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function StudentAiSummarizerHistoryDetail({
  item,
}: {
  item: StudentAiSummaryHistoryItem;
}) {
  const SourceIcon = item.sourceType === "Text" ? Sparkles : FileText;
  const documentSummary = item.documentSummary;

  return (
    <div className="space-y-5 pb-8 pt-1">
      <div className="flex items-center justify-between gap-3">
        <StudentBackButton
          label="Back to summary history"
          href="/student/tools/ai-note-summarizer/history"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            aria-label="Copy summary"
          >
            <Copy className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            aria-label="Save summary"
          >
            <Bookmark className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      <section className="space-y-4">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
            {item.sourceType} Summary
          </span>

          <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
            {item.title}
          </h1>

          <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--student-text-muted)]">
            {item.summaryPreview}
          </p>

          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--student-text-muted)]">
            {item.createdAt}
            <span className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--student-text-soft)]" />
            {item.sourceName}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <StudentCourseStatChip value={item.sourceType} label="source" />
            <StudentCourseStatChip value={item.wordCount} label="summary" />
            <StudentCourseStatChip
              value={item.status}
              label={item.status === "Saved" ? "state" : "status"}
            />
          </div>
        </div>
      </section>

      <DetailSection
        title={
          item.sourceType === "Text"
            ? "Original text"
            : item.sourceType === "PDF"
              ? "PDF source"
              : "Resource source"
        }
      >
        <div className="flex items-start gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <SourceIcon className="h-4.5 w-4.5" strokeWidth={2.1} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-[13px] font-semibold text-[var(--student-text)]">
              {item.sourceName}
            </p>
            <p className="mt-1 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
              {item.sourceContent}
            </p>
          </div>
        </div>
      </DetailSection>

      {documentSummary ? (
        <>
          <DetailSection title="Section breakdown">
            <div className="space-y-3">
              {documentSummary.sections.map((section) => (
                <article
                  key={section.heading}
                  className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
                >
                  <h3 className="text-[13.5px] font-semibold text-[var(--student-text)]">
                    {section.heading}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                    {section.summary}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {section.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--student-accent)]" />
                        <span className="text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                          {point}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </DetailSection>

          <section className="grid gap-4 lg:grid-cols-2">
            <DetailSection title="Key concepts">
              <div className="space-y-2.5">
                {documentSummary.keyConcepts.map((concept) => (
                  <div
                    key={concept.term}
                    className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5"
                  >
                    <p className="text-[12.5px] font-semibold text-[var(--student-text)]">
                      {concept.term}
                    </p>
                    <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
                      {concept.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </DetailSection>

            <DetailSection title="Exam focus">
              <div className="space-y-2.5">
                {documentSummary.examFocus.map((point, index) => (
                  <div
                    key={point}
                    className="flex gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[12px] font-semibold text-[var(--student-accent)]">
                      {index + 1}
                    </span>
                    <p className="text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                      {point}
                    </p>
                  </div>
                ))}
              </div>
            </DetailSection>
          </section>

          <DetailSection title="Revision checklist">
            <div className="grid gap-2.5 sm:grid-cols-2">
              {documentSummary.revisionChecklist.map((action) => (
                <div
                  key={action}
                  className="flex items-center gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                  <p className="text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                    {action}
                  </p>
                </div>
              ))}
            </div>
          </DetailSection>
        </>
      ) : (
        <>
          <DetailSection title="Summary">
            <ul className="space-y-3">
              {item.summaryPoints.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-[var(--student-accent)]" />
                  <span className="text-[13px] leading-6 text-[var(--student-text-muted)]">
                    {point}
                  </span>
                </li>
              ))}
            </ul>
          </DetailSection>

          <DetailSection title="Suggested next steps">
            <div className="space-y-2.5">
              {item.suggestedActions.map((action) => (
                <div
                  key={action}
                  className="flex items-center gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                  <p className="text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                    {action}
                  </p>
                </div>
              ))}
            </div>
          </DetailSection>
        </>
      )}

      <Link
        href="/student/tools/ai-note-summarizer"
        className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
      >
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-[var(--student-text)]">
            Generate another summary
          </p>
          <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
            Return to the AI workspace and summarize new notes or PDFs.
          </p>
        </div>

        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
          <RotateCcw className="h-4 w-4" strokeWidth={2} />
        </span>
      </Link>
    </div>
  );
}
