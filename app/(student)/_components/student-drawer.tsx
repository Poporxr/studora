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
  const blogActive = pathname === "/blog" || pathname.startsWith("/blog/");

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
        className={`absolute inset-0 bg-slate-950/18 backdrop-blur-sm transition ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Student navigation drawer"
        className={`absolute inset-y-0 left-0 flex w-full max-w-sm flex-col border-r border-[#e2e8f0] bg-[rgba(248,250,252,0.98)] p-5 shadow-[0_24px_80px_rgba(15,23,42,0.14)] backdrop-blur-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-600">
              Studora
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              Student navigation
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Switch between your dashboard, courses, tools, updates, and profile.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation drawer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#e2e8f0] bg-white text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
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
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700 shadow-[0_12px_30px_rgba(79,70,229,0.10)]"
                    : "border-transparent bg-transparent text-slate-600 hover:border-[#e2e8f0] hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span
                  className={`relative flex h-11 w-11 items-center justify-center rounded-2xl ${
                    active
                      ? "bg-indigo-100 text-indigo-700"
                      : "bg-slate-100 text-slate-500"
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
            href="/blog"
            aria-current={blogActive ? "page" : undefined}
            onClick={onClose}
            className={`group flex items-center gap-3 rounded-2xl border px-4 py-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 ${
              blogActive
                ? "border-indigo-200 bg-indigo-50 text-indigo-700 shadow-[0_12px_30px_rgba(79,70,229,0.10)]"
                : "border-transparent bg-transparent text-slate-600 hover:border-[#e2e8f0] hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span
              className={`relative flex h-11 w-11 items-center justify-center rounded-2xl ${
                blogActive
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              <Newspaper className="h-5 w-5" strokeWidth={2.1} />
            </span>
            <span className="text-sm font-medium">Blog</span>
          </Link>
        </nav>

        <div className="mt-auto rounded-[22px] border border-[#e2e8f0] bg-slate-50 p-4 shadow-[0_16px_36px_rgba(15,23,42,0.06)]">
          <p className="text-sm font-medium text-slate-900">
            Navigation
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Open any section quickly from this drawer, then return to your work
            without losing context.
          </p>
        </div>
      </aside>
    </div>
  );
}
