"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  MoreHorizontal,
  RotateCcw,
} from "lucide-react";

import { StudentPdfChatWorkspace } from "./student-pdf-chat-workspace";

export function StudentPdfChatPageClient() {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [standaloneView, setStandaloneView] = useState(false);

  return (
    <div className="space-y-4 pb-6 pt-1">
      {!standaloneView ? (
        <div className="flex items-center justify-between">
        <Link
          href="/student/tools"
          aria-label="Back to tools"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
        </Link>

        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Bookmark"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
          >
            <Bookmark className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label="More options"
              aria-expanded={showMoreMenu}
              onClick={() => setShowMoreMenu((value) => !value)}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition ${
                showMoreMenu
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
              }`}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>

            {showMoreMenu ? (
              <div className="absolute right-0 top-12 z-20 w-[210px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_18px_42px_rgba(15,23,42,0.14)]">
                <Link
                  href="/student/tools/pdf-chat/saved"
                  className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <Bookmark
                    className="h-4 w-4 text-[var(--student-accent)]"
                    strokeWidth={2}
                  />
                  Saved chats
                </Link>
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <Bookmark
                    className="h-4 w-4 text-[var(--student-accent)]"
                    strokeWidth={2}
                  />
                  Save current chat
                </button>
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(false)}
                  className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                  Reset chat
                </button>
              </div>
            ) : null}
          </div>
        </div>
        </div>
      ) : null}

      <StudentPdfChatWorkspace onStandaloneChange={setStandaloneView} />
    </div>
  );
}
