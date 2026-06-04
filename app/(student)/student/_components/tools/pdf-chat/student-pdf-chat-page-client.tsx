"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, History, MoreHorizontal, RotateCcw } from "lucide-react";

import { StudentPdfChatWorkspace } from "./student-pdf-chat-workspace";
import {
  StudentToolIconButton,
  StudentToolShell,
} from "../shared/student-tool-shell";

export function StudentPdfChatPageClient({
  backHref,
  entryMode = "manual",
  initialResourceId,
  initialSessionId,
  initialUploadedDocumentId,
}: {
  backHref?: string;
  entryMode?: "manual" | "resource" | "session";
  initialResourceId?: string | null;
  initialSessionId?: string | null;
  initialUploadedDocumentId?: string | null;
}) {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [standaloneView, setStandaloneView] = useState(entryMode === "session");

  return (
    <StudentToolShell
      hideHeader={standaloneView}
      actions={
        <>
          <StudentToolIconButton ariaLabel="Bookmark">
            <Bookmark className="h-[18px] w-[18px]" strokeWidth={2} />
          </StudentToolIconButton>

          <div className="relative">
            <StudentToolIconButton
              ariaLabel="More options"
              active={showMoreMenu}
              onClick={() => setShowMoreMenu((value) => !value)}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
            </StudentToolIconButton>

            {showMoreMenu ? (
              <div className="absolute right-0 top-12 z-20 w-[210px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_18px_42px_rgba(15,23,42,0.14)]">
                <Link
                  href="/student/tools/pdf-chat/saved"
                  className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <History
                    className="h-4 w-4 text-[var(--student-accent)]"
                    strokeWidth={2}
                  />
                  Chat history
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
                <Link
                  href="/student/tools/pdf-chat"
                  className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                  Reset chat
                </Link>
              </div>
            ) : null}
          </div>
        </>
      }
    >
      <StudentPdfChatWorkspace
        key={initialSessionId ?? initialResourceId ?? "upload"}
        backHref={backHref}
        entryMode={entryMode}
        initialResourceId={initialResourceId}
        initialSessionId={initialSessionId}
        initialUploadedDocumentId={initialUploadedDocumentId}
        onStandaloneChange={setStandaloneView}
      />
    </StudentToolShell>
  );
}
