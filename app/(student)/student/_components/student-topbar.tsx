"use client";

import Link from "next/link";
import { Menu } from "lucide-react";

import { DefaultImage } from "./default-image";
import { StudentNotificationsTrigger } from "./student-notifications";
import { StudoraLogo } from "./studora-logo";

type StudentTopbarProps = {
  onMenuOpen: () => void;
};

export function StudentTopbar({ onMenuOpen }: StudentTopbarProps) {
  return (
    <header className="sticky top-0 z-30 hidden border-b border-[var(--student-border)] bg-[var(--student-shell)] backdrop-blur supports-[backdrop-filter]:bg-[var(--student-shell)] md:block">
      <div className="flex h-16 items-center justify-between px-4 sm:px-5 lg:px-8">
        
        {/* LEFT */}
        <div className="flex min-w-0 items-center gap-3 lg:gap-4">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 md:inline-flex lg:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={2} />
        </button>

          <Link href="/student/dashboard" className="flex items-center gap-3">
            <StudoraLogo
              compact
              className="h-8 w-auto text-[var(--student-text)] sm:h-9"
            />
          </Link>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Notifications */}
          <StudentNotificationsTrigger
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            iconClassName="h-5 w-5"
            dotClassName="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#ef4444]"
          />

          {/* Avatar only */}
          <button
            type="button"
            aria-label="Open account menu"
            className="rounded-full transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-slate-600"
          >
            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials="D"
              tone="violet"
              className="h-10 w-10 rounded-full"
            />
          </button>
        </div>
      </div>
    </header>
  );
}
