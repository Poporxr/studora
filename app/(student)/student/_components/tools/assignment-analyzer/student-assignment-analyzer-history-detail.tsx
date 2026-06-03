import type { ReactNode } from "react";
import Link from "next/link";
import { ClipboardPen, Copy, RotateCcw } from "lucide-react";

import type { StudentAssignmentHistoryItem } from "@/lib/student-assignment-history";
import { StudentBackButton } from "../../student-back-button";
import { StudentCourseStatChip } from "../../student-course-stat-chip";

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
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

function TextList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return (
      <p className="text-[13px] leading-6 text-[var(--student-text-muted)]">
        No saved items for this section.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((item, index) => (
        <div
          key={`${item}-${index}`}
          className="flex items-start gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3.5 py-3"
        >
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[12px] font-semibold text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
            {index + 1}
          </span>
          <p className="text-[13px] leading-6 text-[var(--student-text)]">
            {item}
          </p>
        </div>
      ))}
    </div>
  );
}

export function StudentAssignmentAnalyzerHistoryDetail({
  analysis,
}: {
  analysis: StudentAssignmentHistoryItem;
}) {
  return (
    <div className="space-y-5 pb-8 pt-1">
      <div className="flex items-center justify-between gap-3">
        <StudentBackButton
          label="Back to assignment history"
          href="/student/tools/assignment-analyzer/history"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            aria-label="Copy assignment analysis"
          >
            <Copy className="h-4 w-4" strokeWidth={2} />
          </button>
          <Link
            href="/student/tools/assignment-analyzer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            aria-label="Analyze another assignment"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>
      </div>

      <section className="space-y-4">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
            Assignment Analysis
          </span>

          <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
            {analysis.title}
          </h1>

          <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--student-text-muted)]">
            {analysis.feedback || analysis.inputPreview}
          </p>

          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--student-text-muted)]">
            {analysis.createdAt}
            <span className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--student-text-soft)]" />
            {analysis.courseCode}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <StudentCourseStatChip value={analysis.courseCode} label="course" />
            <StudentCourseStatChip value={analysis.wordCount} label="length" />
            <StudentCourseStatChip
              value={analysis.estimatedGrade ?? "Plan"}
              label="target"
            />
          </div>
        </div>
      </section>

      <DetailSection title="Brief source">
        <div className="flex items-start gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <ClipboardPen className="h-4.5 w-4.5" strokeWidth={2.1} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-[13px] font-semibold text-[var(--student-text)]">
              {analysis.courseCode}
            </p>
            <p className="mt-1 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
              {analysis.inputPreview || "Assignment brief saved from this analysis."}
            </p>
          </div>
        </div>
      </DetailSection>

      {analysis.questionAnalyses?.length ? (
        <DetailSection title="Question-by-question guidance">
          <div className="space-y-3">
            {analysis.questionAnalyses.map((item) => (
              <article
                key={`${item.label}-${item.focus}`}
                className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[14px] font-semibold text-[var(--student-text)]">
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
        </DetailSection>
      ) : null}

      <DetailSection title="Assignment structure">
        <div className="space-y-3">
          {analysis.sections.map((section, index) => (
            <article
              key={`${section.title}-${index}`}
              className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[12px] font-semibold text-[var(--student-accent)]">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[13.5px] font-semibold text-[var(--student-text)]">
                    {section.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                    {section.purpose}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-[var(--student-accent)]">
                    Suggested share: {section.wordShare}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </DetailSection>

      <DetailSection title="Key points">
        <TextList items={analysis.keyPoints} />
      </DetailSection>

      {analysis.includeReferences ? (
        <DetailSection title="Reference direction">
          <TextList items={analysis.references} />
        </DetailSection>
      ) : null}

      {analysis.openingPreview ? (
        <DetailSection title="Introduction preview">
          <p className="text-[14px] leading-7 text-[var(--student-text-muted)]">
            {analysis.openingPreview}
          </p>
        </DetailSection>
      ) : null}

      <Link
        href="/student/tools/assignment-analyzer"
        className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
      >
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-[var(--student-text)]">
            Analyze another assignment
          </p>
          <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
            Return to the analyzer and create a new structure plan.
          </p>
        </div>

        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
          <RotateCcw className="h-4 w-4" strokeWidth={2} />
        </span>
      </Link>
    </div>
  );
}
