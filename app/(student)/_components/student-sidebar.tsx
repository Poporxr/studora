"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";

import {
  isStudentNavItemActive,
  studentNavItems,
} from "./student-nav-config";

export function StudentSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden h-full w-[280px] shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col dark:border-white/10 dark:bg-[#0b1020]">
      <div className="flex h-full flex-col px-4 py-5">
        <div className="mb-6 px-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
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
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20 ${
                  active
                    ? "bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                <span
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                    active
                      ? "border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-white/10 dark:text-white"
                      : "border-transparent bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-700 dark:bg-white/5 dark:text-slate-400 dark:group-hover:bg-white/10 dark:group-hover:text-white"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" strokeWidth={2} />
                  {item.showIndicator && !active ? (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500" />
                  ) : null}
                </span>

                <span className="flex-1 text-sm font-medium">{item.label}</span>

                {active ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-white" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-slate-200 pt-4 dark:border-white/10">
          <button
            type="button"
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-slate-600 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 dark:text-slate-400 dark:hover:bg-red-500/10 dark:hover:text-red-300 dark:focus-visible:ring-red-500/20"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition group-hover:bg-red-100 group-hover:text-red-600 dark:bg-white/5 dark:text-slate-400 dark:group-hover:bg-red-500/10 dark:group-hover:text-red-300">
              <LogOut className="h-4.5 w-4.5" strokeWidth={2} />
            </span>
            <span className="text-sm font-medium">Log out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}