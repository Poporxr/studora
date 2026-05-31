import type { ReactNode } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  FileText,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";

import type { StudentSavedQuizSession } from "./student-quiz-saved-data";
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

function ScoreCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "neutral" | "success" | "danger";
}) {
  const toneClass =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
      : tone === "danger"
        ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
        : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)]";

  return (
    <div className={`rounded-[14px] border px-3 py-3 ${toneClass}`}>
      <p className="text-[18px] font-semibold leading-none">{value}</p>
      <p className="mt-1 text-[11px] font-medium opacity-75">{label}</p>
    </div>
  );
}

export function StudentQuizSavedDetail({
  session,
}: {
  session: StudentSavedQuizSession;
}) {
  return (
    <div className="space-y-5 pb-8 pt-1">
      <div className="flex items-center justify-between gap-3">
        <StudentBackButton
          label="Back to quiz history"
          href="/student/tools/quiz-generator/saved"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            aria-label="Copy quiz session"
          >
            <Copy className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/15"
            aria-label="Delete saved quiz session"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      <section className="space-y-4">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
            Quiz History
          </span>

          <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
            {session.title}
          </h1>

          <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--student-text-muted)]">
            {session.summary}
          </p>

          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--student-text-muted)]">
            {session.createdAt}
            <span className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--student-text-soft)]" />
            {session.sourceName}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <StudentCourseStatChip value={session.course} label="course" />
            <StudentCourseStatChip value={`${session.score}%`} label="score" />
            <StudentCourseStatChip value={session.status} label="status" />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2.5">
        <ScoreCard
          label="attempted"
          value={String(session.attempted)}
          tone="neutral"
        />
        <ScoreCard label="passed" value={String(session.passed)} tone="success" />
        <ScoreCard label="failed" value={String(session.failed)} tone="danger" />
      </div>

      <DetailSection title="Quiz source">
        <div className="flex items-start gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <FileText className="h-4.5 w-4.5" strokeWidth={2.1} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-[13px] font-semibold text-[var(--student-text)]">
              {session.sourceName}
            </p>
            <p className="mt-1 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
              {session.sourceType} source • {session.difficulty} difficulty •{" "}
              {session.questionType}
            </p>
          </div>
        </div>
      </DetailSection>

      <DetailSection title="Question review">
        <div className="space-y-3">
          {session.questions.map((question, index) => {
            const isCorrect = question.selectedAnswer === question.correctAnswer;

            return (
              <article
                key={question.id}
                className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[12px] font-semibold text-[var(--student-accent)]">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold leading-5 text-[var(--student-text)]">
                      {question.question}
                    </p>

                    <div className="mt-3 space-y-1.5">
                      {question.options.map((option) => {
                        const selected = option === question.selectedAnswer;
                        const correct = option === question.correctAnswer;

                        return (
                          <div
                            key={option}
                            className={`rounded-[10px] border px-3 py-2 text-[12px] ${
                              correct
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
                                : selected
                                  ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300"
                                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)]"
                            }`}
                          >
                            {option}
                          </div>
                        );
                      })}
                    </div>

                    <div
                      className={`mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium ${
                        isCorrect
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" strokeWidth={2} />
                      )}
                      {isCorrect ? "Correct" : "Missed"}
                    </div>

                    <p className="mt-2 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                      {question.explanation}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </DetailSection>

      <Link
        href="/student/tools/quiz-generator"
        className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
      >
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-[var(--student-text)]">
            Generate another quiz
          </p>
          <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
            Return to the quiz generator and create a new practice session.
          </p>
        </div>

        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
          <RotateCcw className="h-4 w-4" strokeWidth={2} />
        </span>
      </Link>
    </div>
  );
}
