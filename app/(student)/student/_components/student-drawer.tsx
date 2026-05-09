"use client";

import Link from "next/link";
import { Newspaper, X } from "lucide-react";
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
  const blogActive =
    pathname === "/student/blog" || pathname.startsWith("/student/blog/");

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
        className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Student navigation drawer"
        className={`absolute inset-y-0 left-0 flex w-full max-w-sm flex-col border-r border-[var(--student-border)] bg-[var(--student-shell-strong)] p-5 shadow-[var(--student-shadow-lg)] backdrop-blur-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--student-accent)]">
              Studora
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--student-text)]">
              Student navigation
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--student-text-muted)]">
              Switch between your dashboard, courses, tools, updates, and profile.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation drawer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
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
                className={`group flex items-center gap-3 rounded-2xl border px-4 py-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] ${
                  active
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)] shadow-[var(--student-shadow)]"
                    : "border-transparent bg-transparent text-[var(--student-text-muted)] hover:border-[var(--student-border)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                }`}
              >
                <span
                  className={`relative flex h-11 w-11 items-center justify-center rounded-2xl ${
                    active
                      ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                      : "bg-[var(--student-surface-alt)] text-[var(--student-text-muted)]"
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.1} />
                  {item.showIndicator && !active ? (
                    <span className="absolute right-[9px] top-[9px] h-1.5 w-1.5 rounded-full bg-[#ef4444]" />
                  ) : null}
                </span>
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}

          <Link
            href="/student/blog"
            aria-current={blogActive ? "page" : undefined}
            onClick={onClose}
            className={`group flex items-center gap-3 rounded-2xl border px-4 py-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] ${
              blogActive
                ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)] shadow-[var(--student-shadow)]"
                : "border-transparent bg-transparent text-[var(--student-text-muted)] hover:border-[var(--student-border)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
            }`}
          >
            <span
              className={`relative flex h-11 w-11 items-center justify-center rounded-2xl ${
                blogActive
                  ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "bg-[var(--student-surface-alt)] text-[var(--student-text-muted)]"
              }`}
            >
              <Newspaper className="h-5 w-5" strokeWidth={2.1} />
            </span>
            <span className="text-sm font-medium">Blog</span>
          </Link>
        </nav>

        <div className="mt-auto rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-4 shadow-[var(--student-shadow)]">
          <p className="text-sm font-medium text-[var(--student-text)]">
            Navigation
          </p>
          <p className="mt-1 text-sm leading-6 text-[var(--student-text-muted)]">
            Open any section quickly from this drawer, then return to your work
            without losing context.
          </p>
        </div>
      </aside>
    </div>
  );
}
