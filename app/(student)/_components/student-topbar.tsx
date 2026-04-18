"use client";

import Link from "next/link";
import { Bell, Menu } from "lucide-react";

import { StudoraLogo } from "./studora-logo";

type StudentTopbarProps = {
  onMenuOpen: () => void;
};

export function StudentTopbar({ onMenuOpen }: StudentTopbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-white/10 dark:bg-[#0b1020]/90 dark:supports-[backdrop-filter]:bg-[#0b1020]/75">
      <div className="flex h-16 items-center justify-between px-4 sm:px-5 lg:px-8">
        
        {/* LEFT */}
        <div className="flex min-w-0 items-center gap-3 lg:gap-4">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10 md:inline-flex lg:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={2} />
        </button>

          <Link href="/dashboard" className="flex items-center gap-3">
            <StudoraLogo
              compact
              className="h-8 w-auto text-slate-900 dark:text-white sm:h-9"
            />
          </Link>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Notifications */}
          <button
            type="button"
            aria-label="Open notifications"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
          >
            <Bell className="h-5 w-5" strokeWidth={2} />
            <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500" />
          </button>

          {/* Avatar only */}
          <button
            type="button"
            aria-label="Open account menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-900 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:border-white/10 dark:bg-white dark:text-slate-900"
          >
            D
          </button>
        </div>
      </div>
    </header>
  );
}
