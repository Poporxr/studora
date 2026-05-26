"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Layers3 } from "lucide-react";

import {
  isStudentNavItemActive,
  studentNavItems,
} from "./student-nav-config";

export function StudentMobileBottomNav() {
  const pathname = usePathname();
  const [hiddenByTool, setHiddenByTool] = useState(false);

  useEffect(() => {
    const handleVisibility = (event: Event) => {
      const customEvent = event as CustomEvent<{ hidden: boolean }>;
      setHiddenByTool(Boolean(customEvent.detail?.hidden));
    };

    window.addEventListener("student-mobile-nav-visibility", handleVisibility);

    return () => {
      window.removeEventListener(
        "student-mobile-nav-visibility",
        handleVisibility,
      );
    };
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 transition duration-300 ease-out md:hidden ${
        hiddenByTool
          ? "translate-y-full opacity-0"
          : "translate-y-0 opacity-100"
      }`}
      aria-hidden={hiddenByTool}
    >
      <nav
        aria-label="Student mobile navigation"
        className="pointer-events-auto flex w-full items-end justify-between border-t border-[var(--student-border)] bg-[var(--student-shell-strong)] px-2 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-1 shadow-[0_-10px_30px_rgba(15,23,42,0.05)] backdrop-blur-xl dark:shadow-[0_-10px_30px_rgba(0,0,0,0.22)]"
      >
        {studentNavItems
          .filter(
            (item) =>
              !["/student/bookmarks", "/student/settings/saved"].includes(
                item.href,
              ),
          )
          .map((item) => {
          const isResourcesItem =
            item.href === "/student/resources" ||
            item.href === "/student/courses" ||
            item.label.toLowerCase() === "resources";

          const href = isResourcesItem ? "/student/courses" : item.href;

          const active =
            isStudentNavItemActive(pathname, item) ||
            (isResourcesItem &&
              (pathname.startsWith("/student/courses") ||
                pathname.startsWith("/student/resources")));

          const Icon = isResourcesItem ? Layers3 : item.icon;

          const mobileLabel =
            item.href === "/student/home"
              ? "Home"
              : isResourcesItem
                ? "Courses"
                : item.label;

          return (
            <Link
              key={item.href}
              href={href}
              aria-current={active ? "page" : undefined}
              className="group flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-0.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
            >
              <span
                className={`relative flex h-10 w-10 items-center justify-center rounded-[13px] transition-all duration-200 ${
                  active
                    ? "scale-110 text-[var(--student-accent)]"
                    : "text-[var(--student-text-muted)] group-hover:bg-[var(--student-surface-alt)] group-hover:text-[var(--student-text)]"
                }`}
              >
                <Icon
                  className={`transition-all duration-200 ${
                    active
                      ? "h-[22px] w-[22px] fill-current"
                      : "h-[18px] w-[18px] fill-none"
                  }`}
                  strokeWidth={active ? 3.1 : 2.7}
                />

                {item.showIndicator && !active ? (
                  <span className="absolute right-[7px] top-[7px] h-1.5 w-1.5 rounded-full bg-red-500" />
                ) : null}
              </span>

              <span
                className={`max-w-full truncate leading-none transition ${
                  active
                    ? "text-[11.5px] font-extrabold text-[var(--student-accent)]"
                    : "text-[10px] font-medium text-[var(--student-text-muted)] group-hover:text-[var(--student-text)]"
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
