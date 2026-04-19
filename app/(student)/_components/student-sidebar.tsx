"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Newspaper } from "lucide-react";

import {
  isStudentNavItemActive,
  studentNavItems,
} from "./student-nav-config";

export function StudentSidebar() {
  const pathname = usePathname();
  const blogActive =
    pathname === "/blog" || pathname.startsWith("/blog/");

  return (
    <aside className="hidden h-full w-[280px] shrink-0 border-r border-[#e2e8f0] bg-white lg:flex lg:flex-col">
      <div className="flex h-full flex-col px-4 py-5">
        <div className="mb-6 px-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
            Navigation
          </p>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto no-scrollbar">
          {studentNavItems.map((item) => {
            const active = isStudentNavItemActive(pathname, item);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 ${
                  active
                    ? "bg-indigo-50 text-indigo-700 shadow-[0_8px_18px_rgba(79,70,229,0.10)]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                    active
                      ? "border-indigo-200 bg-indigo-100 text-indigo-700"
                      : "border-transparent bg-slate-100 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-700"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" strokeWidth={2} />
                  {item.showIndicator && !active ? (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#ef4444]" />
                  ) : null}
                </span>

                <span className="flex-1 text-sm font-medium">{item.label}</span>

                {active ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                ) : null}
              </Link>
            );
          })}

          <Link
            href="/blog"
            aria-current={blogActive ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 ${
              blogActive
                ? "bg-indigo-50 text-indigo-700 shadow-[0_8px_18px_rgba(79,70,229,0.10)]"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                blogActive
                  ? "border-indigo-200 bg-indigo-100 text-indigo-700"
                  : "border-transparent bg-slate-100 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-700"
              }`}
            >
              <Newspaper className="h-4.5 w-4.5" strokeWidth={2} />
            </span>

            <span className="flex-1 text-sm font-medium">Blog</span>

            {blogActive ? (
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
            ) : null}
          </Link>
        </nav>

        <div className="mt-4 border-t border-[#e2e8f0] pt-2">
          <button
            type="button"
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-slate-600 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition group-hover:bg-red-100 group-hover:text-red-600">
              <LogOut className="h-4.5 w-4.5" strokeWidth={2} />
            </span>
            <span className="text-sm font-medium">Log out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
