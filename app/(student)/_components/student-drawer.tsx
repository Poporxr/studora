"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import {
  isStudentNavItemActive,
  studentNavItems,
} from "./student-nav-config";

type StudentDrawerProps = {
  open: boolean;
  onClose: () => void;
};

export function StudentDrawer({ open, onClose }: StudentDrawerProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 hidden md:block lg:hidden ${
        open ? "" : "pointer-events-none"
      }`}
      aria-hidden={!open}
    >
      <button
        type="button"
        aria-label="Close navigation drawer"
        onClick={onClose}
        className={`absolute inset-0 bg-slate-950/30 backdrop-blur-sm transition dark:bg-black/50 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Student navigation drawer"
        className={`absolute inset-y-0 left-0 flex w-full max-w-sm flex-col border-r border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(244,247,255,0.94))] p-5 shadow-[0_24px_80px_rgba(15,23,42,0.18)] backdrop-blur-2xl transition-transform duration-300 ease-out dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(8,10,24,0.98),rgba(9,10,22,0.96))] dark:shadow-[0_24px_80px_rgba(0,0,0,0.42)] ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-violet-600 dark:text-violet-300">
              Studora
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Student navigation
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-zinc-400">
              Switch between your dashboard, courses, tools, updates, and profile.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation drawer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/90 text-slate-700 transition hover:border-violet-300/60 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-100 dark:hover:border-violet-400/35 dark:hover:text-violet-200"
          >
            <X className="h-5 w-5" strokeWidth={2.1} />
          </button>
        </div>

        <nav aria-label="Student drawer navigation" className="space-y-2">
          {studentNavItems.map((item) => {
            const active = isStudentNavItemActive(pathname, item);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={onClose}
                className={`group flex items-center gap-3 rounded-2xl border px-4 py-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 ${
                  active
                    ? "border-violet-200 bg-violet-50 text-violet-800 shadow-[0_12px_30px_rgba(124,58,237,0.10)] dark:border-violet-500/25 dark:bg-violet-500/10 dark:text-violet-200 dark:shadow-[0_12px_30px_rgba(124,58,237,0.18)]"
                    : "border-transparent bg-transparent text-slate-600 hover:border-slate-200 hover:bg-white/80 hover:text-slate-900 dark:text-zinc-400 dark:hover:border-white/10 dark:hover:bg-white/[0.05] dark:hover:text-white"
                }`}
              >
                <span
                  className={`relative flex h-11 w-11 items-center justify-center rounded-2xl ${
                    active
                      ? "bg-[linear-gradient(180deg,#7c3aed,#5b21b6)] text-white"
                      : "bg-slate-100 text-slate-500 dark:bg-white/[0.05] dark:text-zinc-400"
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.1} />
                  {item.showIndicator && !active ? (
                    <span className="absolute right-[9px] top-[9px] h-1.5 w-1.5 rounded-full bg-pink-500" />
                  ) : null}
                </span>
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-[22px] border border-slate-200/80 bg-white/82 p-4 shadow-[0_16px_36px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-white/[0.04] dark:shadow-[0_18px_42px_rgba(0,0,0,0.24)]">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Navigation
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-zinc-400">
            Open any section quickly from this drawer, then return to your work
            without losing context.
          </p>
        </div>
      </aside>
    </div>
  );
}
