"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  FileText,
  MoreHorizontal,
  MessageCircle,
  Trash2,
} from "lucide-react";

import type { StudentPdfChatSavedItem } from "./student-pdf-chat-saved-data";

export function StudentPdfChatSavedCard({
  item,
}: {
  item: StudentPdfChatSavedItem;
}) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <Link
      href={`/student/tools/pdf-chat/saved/${item.id}`}
      className="block rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
          <MessageCircle className="h-4.5 w-4.5" strokeWidth={2.1} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-[var(--student-surface-alt)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
                  PDF Chat
                </span>
                {item.status === "Saved" ? (
                  <span className="inline-flex items-center gap-1 text-[9px] font-medium text-[var(--student-accent)]">
                    <Bookmark className="h-3 w-3" strokeWidth={2} />
                    Saved
                  </span>
                ) : null}
              </div>

              <h2 className="mt-1.5 line-clamp-1 text-[14px] font-semibold tracking-tight text-[var(--student-text)]">
                {item.title}
              </h2>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  setShowMenu((value) => !value);
                }}
                aria-label={`Open options for ${item.title}`}
                aria-expanded={showMenu}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border transition ${
                  showMenu
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                    : "border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] hover:text-[var(--student-accent)]"
                }`}
              >
                <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
              </button>

              {showMenu ? (
                <div
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                  className="absolute right-0 top-9 z-20 w-[142px] rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_16px_34px_rgba(15,23,42,0.14)]"
                >
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[12px] font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                    Delete
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <p className="mt-2 line-clamp-2 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
            {item.summary}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              <FileText className="h-3 w-3" strokeWidth={2} />
              {item.pdfName}
            </span>
            <span className="inline-flex rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              {item.createdAt}
            </span>
            <span className="inline-flex rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              {item.questionCount} questions
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
