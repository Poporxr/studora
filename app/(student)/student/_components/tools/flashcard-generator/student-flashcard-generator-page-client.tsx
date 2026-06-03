"use client";

import Link from "next/link";
import { Bookmark, History, MoreHorizontal, RotateCcw } from "lucide-react";
import { useState } from "react";

import { StudentFlashcardGeneratorWorkspace } from "./student-flashcard-generator-workspace";
import {
  StudentToolIconButton,
  StudentToolShell,
} from "../shared/student-tool-shell";

export function StudentFlashcardGeneratorPageClient({
  initialResourceId,
}: {
  initialResourceId?: string | null;
}) {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [standaloneView, setStandaloneView] = useState(false);

  return (
    <StudentToolShell
      hideHeader={standaloneView}
      actions={
        <>
          <StudentToolIconButton ariaLabel="Bookmark flashcard tool">
            <Bookmark className="h-[18px] w-[18px]" strokeWidth={2} />
          </StudentToolIconButton>

          <div className="relative">
            <StudentToolIconButton
              ariaLabel="More options"
              active={showMoreMenu}
              onClick={() => setShowMoreMenu((current) => !current)}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
            </StudentToolIconButton>

            {showMoreMenu ? (
              <div className="absolute right-0 top-12 z-20 w-[220px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_18px_42px_rgba(15,23,42,0.14)]">
                <Link
                  href="/student/tools/flashcard-generator/history"
                  className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <History
                    className="h-4 w-4 text-[var(--student-accent)]"
                    strokeWidth={2}
                  />
                  Deck history
                </Link>
                <Link
                  href="/student/tools/flashcard-generator"
                  className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                  Reset workspace
                </Link>
              </div>
            ) : null}
          </div>
        </>
      }
    >
      <StudentFlashcardGeneratorWorkspace
        key={initialResourceId ?? "text"}
        initialResourceId={initialResourceId}
        onStandaloneChange={setStandaloneView}
      />
    </StudentToolShell>
  );
}
