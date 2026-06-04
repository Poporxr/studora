"use client";

import { useState } from "react";
import Link from "next/link";
import {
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
      href={`/student/tools/pdf-chat/session/${item.id}`}
      className="block rounded-[12px] px-2.5 py-2 transition hover:bg-[var(--student-surface-alt)]"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[var(--student-text-muted)]">
          <MessageCircle className="h-4 w-4" strokeWidth={2.1} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="line-clamp-1 text-[14px] font-semibold tracking-tight text-[var(--student-text)]">
                {item.title}
              </h2>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--student-text-muted)]">
                {item.pdfName} · {item.questionCount} questions
              </p>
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
        </div>
      </div>
    </Link>
  );
}
