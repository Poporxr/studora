"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { StudentChatsBadge } from "./student-chats-provider";
import { Layers3 } from "lucide-react";

import {
  isStudentNavItemActive,
  studentNavItems,
} from "./student-nav-config";

export function StudentMobileBottomNav({ guest = false }: { guest?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const [hiddenByTool, setHiddenByTool] = useState(false);

  useEffect(() => {
    if (!guest || !isSignedIn) return;
    const leaveGuestPage = () => router.replace("/student/home");
    leaveGuestPage();
    window.addEventListener("pageshow", leaveGuestPage);
    return () => window.removeEventListener("pageshow", leaveGuestPage);
  }, [guest, isSignedIn, router]);

  useEffect(() => {
    const handleVisibility = (event: Event) => {
      const customEvent = event as CustomEvent<{ hidden: boolean }>;
      setHiddenByTool(Boolean(customEvent.detail?.hidden));
    };
    window.addEventListener("student-mobile-nav-visibility", handleVisibility);
    return () => {
      window.removeEventListener("student-mobile-nav-visibility", handleVisibility);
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
        className="pointer-events-auto flex w-full items-end justify-between border-t border-slate-200/80 bg-[#f5f5f5]/90 shadow-[0_-1px_0_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0d0d0d]/90 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-1.5"
      >
        {studentNavItems
          .filter(
            (item) =>
              guest ? ["/student/home", "/student/courses"].includes(item.href) : !["/student/bookmarks", "/student/clipped"].includes(item.href),
          )
          .map((item) => {
            const isResourcesItem =
              item.href === "/student/resources" ||
              item.href === "/student/courses" ||
              item.label.toLowerCase() === "resources";

            const href = guest ? (isResourcesItem ? "/guest/courses" : "/") : isResourcesItem ? "/student/courses" : item.href;

            const active = guest ? pathname === href :
              isStudentNavItemActive(pathname, item) ||
              (isResourcesItem &&
                (pathname.startsWith("/student/courses") ||
                  pathname.startsWith("/student/resources")));

            const Icon = isResourcesItem ? Layers3 : item.icon;

            const mobileLabel =
              item.href === "/student/home"
                ? guest ? "Feed" : "Home"
                : isResourcesItem
                  ? "Courses"
                  : item.label;

            return (
              <Link
                key={item.href}
                href={href}
                prefetch={href === "/student/search" || href === "/student/home" ? true : undefined}
                aria-current={active ? "page" : undefined}
                className="group flex min-w-0 flex-1 flex-col items-center gap-1 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20"
              >
                <span
                  className={`relative flex h-9 w-9 items-center justify-center transition-all duration-200 ${
                    active
                      ? "text-slate-950 dark:text-white"
                      : "text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
                  }`}
                >
                  <Icon
                    className={`transition-all duration-200 ${
                      guest ? "h-6 w-6 fill-none" : active
                        ? "h-[23px] w-[23px] fill-current"
                        : "h-[18px] w-[18px] fill-none"
                    }`}
                    strokeWidth={active ? 3 : 2.2}
                  />

                  {item.href === "/student/chats" && <StudentChatsBadge />}
                  {item.showIndicator && !active ? (
                    <span className="absolute right-[6px] top-[6px] h-1.5 w-1.5 rounded-full bg-red-400" />
                  ) : null}
                </span>

                <span
                  className={`max-w-full truncate leading-none transition-all duration-200 ${
                    guest ? `text-xs ${active ? "font-bold text-slate-950 dark:text-white" : "font-medium text-slate-500 dark:text-slate-400"}` : active
                      ? "text-[11px] font-black text-slate-950 dark:text-white"
                      : "text-[10px] font-medium text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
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
