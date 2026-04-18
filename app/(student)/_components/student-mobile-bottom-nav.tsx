"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  isStudentNavItemActive,
  studentNavItems,
} from "./student-nav-config";

export function StudentMobileBottomNav() {
  const pathname = usePathname();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.8rem)] md:hidden">
      <nav
        aria-label="Student mobile navigation"
        className="pointer-events-auto mx-auto flex max-w-md items-end justify-between rounded-[28px] border border-slate-200/80 bg-white/88 px-2 py-2 shadow-[0_24px_60px_rgba(15,23,42,0.18)] backdrop-blur-2xl dark:border-white/10 dark:bg-[rgba(8,10,24,0.88)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.36)]"
      >
        {studentNavItems.map((item) => {
          const active = isStudentNavItemActive(pathname, item);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 ${
                active
                  ? "text-violet-700 dark:text-violet-200"
                  : "text-slate-500 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-white"
              }`}
            >
              <span
                className={`relative flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                  active
                    ? "bg-[linear-gradient(180deg,#7c3aed,#5b21b6)] text-white shadow-[0_14px_32px_rgba(124,58,237,0.34)]"
                    : "bg-slate-100/80 text-slate-500 dark:bg-white/[0.05] dark:text-zinc-400"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
                {item.showIndicator && !active ? (
                  <span className="absolute right-[8px] top-[8px] h-1.5 w-1.5 rounded-full bg-pink-500" />
                ) : null}
              </span>
              <span className="truncate text-[10px] font-medium leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
