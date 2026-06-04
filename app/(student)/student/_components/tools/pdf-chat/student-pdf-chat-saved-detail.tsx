import type { ReactNode } from "react";
import Link from "next/link";
import {
  Copy,
  FileText,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";

import type { StudentPdfChatSavedItem } from "./student-pdf-chat-saved-data";
import { StudentCourseStatChip } from "../../student-course-stat-chip";
import { StudentBackButton } from "../../student-back-button";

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

export function StudentPdfChatSavedDetail({
  item,
}: {
  item: StudentPdfChatSavedItem;
}) {
  return (
    <div className="space-y-5 pb-8 pt-1">
      <div className="flex items-center justify-between gap-3">
        <StudentBackButton
          label="Back to saved PDF chats"
          href="/student/tools/pdf-chat/saved"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            aria-label="Copy chat"
          >
            <Copy className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
            aria-label="Delete saved chat"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      <section className="space-y-4">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
            PDF Chat
          </span>

          <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
            {item.title}
          </h1>

          <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--student-text-muted)]">
            {item.summary}
          </p>

          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--student-text-muted)]">
            {item.createdAt}
            <span className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--student-text-soft)]" />
            {item.pdfName}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <StudentCourseStatChip value={item.course} label="course" />
            <StudentCourseStatChip
              value={String(item.questionCount)}
              label="questions"
            />
            <StudentCourseStatChip value={item.status} label="status" />
          </div>
        </div>
      </section>

      <DetailSection title="PDF source">
        <div className="flex items-start gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <FileText className="h-4.5 w-4.5" strokeWidth={2.1} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-[13px] font-semibold text-[var(--student-text)]">
              {item.pdfName}
            </p>
            <p className="mt-1 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
              {item.course} material • {item.pdfSize} • used for this saved
              PDF conversation.
            </p>
          </div>
        </div>
      </DetailSection>

      <DetailSection title="Conversation">
        <div className="space-y-3">
          {item.messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`flex ${
                message.role === "student" ? "justify-end" : "justify-start"
              }`}
            >
              {message.role === "ai" ? (
                <div className="mr-2 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                </div>
              ) : null}
              <div
                className={`max-w-[82%] rounded-[14px] px-4 py-3 text-[13px] leading-relaxed ${
                  message.role === "student"
                    ? "rounded-br-[4px] bg-[var(--student-accent)] text-white"
                    : "rounded-bl-[4px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)]"
                }`}
              >
                {message.text}
              </div>
            </div>
          ))}
        </div>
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

      <Link
        href={item.continueHref ?? "/student/tools/pdf-chat"}
        className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
      >
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-[var(--student-text)]">
            {item.continueHref ? "Continue this PDF chat" : "Start another PDF chat"}
          </p>
          <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
            {item.continueHref
              ? "Reopen the prepared resource and keep asking from the same material."
              : "Upload a PDF and ask new questions from your study material."}
          </p>
        </div>

        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
          <RotateCcw className="h-4 w-4" strokeWidth={2} />
        </span>
      </Link>
    </div>
  );
}
