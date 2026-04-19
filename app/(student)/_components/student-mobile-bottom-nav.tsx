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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 md:hidden">
      <nav
        aria-label="Student mobile navigation"
        className="pointer-events-auto flex w-full items-end justify-between border-t border-[#e2e8f0] bg-[rgba(248,250,252,0.98)] px-2 pb-[calc(env(safe-area-inset-bottom,0px)+0.55rem)] pt-2 shadow-[0_-10px_30px_rgba(15,23,42,0.05)] backdrop-blur-xl"
      >
        {studentNavItems.map((item) => {
          const active = isStudentNavItemActive(pathname, item);
          const Icon = item.icon;
          const mobileLabel = item.href === "/dashboard" ? "Home" : item.label;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="group flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-0.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50"
            >
              <span
                className={`relative flex h-10 w-10 items-center justify-center rounded-[13px] transition-all duration-200 ${
                  active
                    ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
                    : "text-slate-500 group-hover:bg-slate-100 group-hover:text-slate-900"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={2.45} />

                {item.showIndicator && !active ? (
                  <span className="absolute right-[7px] top-[7px] h-1.5 w-1.5 rounded-full bg-red-500" />
                ) : null}
              </span>

              <span
                className={`max-w-full truncate text-[10px] font-medium leading-none tracking-[-0.01em] transition ${
                  active ? "text-indigo-700" : "text-slate-600 group-hover:text-slate-900"
                }`}
              >
                {mobileLabel}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}