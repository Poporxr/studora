"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { StudentDrawer } from "./student/_components/student-drawer";
import { StudentMobileBottomNav } from "./student/_components/student-mobile-bottom-nav";
import {
  StudentNotificationsPanel,
  StudentNotificationsProvider,
} from "./student/_components/student-notifications";
import { StudentSidebar } from "./student/_components/student-sidebar";
import { StudentTopbar } from "./student/_components/student-topbar";

export type StudentSession = {
  name: string;
  email: string;
  role: string;
};

export function StudentShellClient({
  children,
  user,
}: {
  children: ReactNode;
  user: StudentSession;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);
  const isDashboardHome = pathname === "/student/home";
  const isDashboardSecondary = pathname.startsWith("/student/home/");
  const isSearchPage = pathname === "/student/search";
  const isPostPage = pathname.startsWith("/student/post/");
  const isPublicProfilePage =
    pathname === "/student/profile" || pathname.startsWith("/student/user-profile/");
  const useDashboardChrome = isDashboardHome || isDashboardSecondary;
  const useFeedChrome = useDashboardChrome || isPostPage || isPublicProfilePage;

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return (
    <StudentNotificationsProvider>
      <div className="h-dvh overflow-hidden bg-[var(--student-app-bg)] text-[var(--student-text)] transition-colors duration-300">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.08),transparent_24%),radial-gradient(circle_at_84%_18%,rgba(79,70,229,0.05),transparent_22%)] dark:bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.12),transparent_28%),radial-gradient(circle_at_84%_18%,rgba(59,130,246,0.08),transparent_24%)]" />
          <div className="absolute left-[-8rem] top-[-10rem] h-80 w-80 rounded-full bg-indigo-500/8 blur-[130px] dark:bg-indigo-500/12" />
          <div className="absolute right-[-7rem] top-[14%] h-72 w-72 rounded-full bg-sky-400/5 blur-[120px] dark:bg-sky-500/10" />
        </div>

        <StudentDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <StudentNotificationsPanel />

        <div className="relative flex h-full w-full">
          <div className="relative flex h-full w-full flex-1 overflow-hidden border border-[var(--student-border)] bg-[var(--student-shell)] shadow-[0_0_0_1px_rgba(255,255,255,0.9),0_24px_64px_rgba(15,23,42,0.08)] backdrop-blur-2xl transition-colors duration-300 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_28px_72px_rgba(0,0,0,0.28)]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--student-border-strong)] to-transparent" />

            <StudentSidebar user={user} />

            <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
              {useFeedChrome ? null : (
                <StudentTopbar user={user} onMenuOpen={() => setDrawerOpen(true)} />
              )}

              <main
                ref={mainRef}
                className={`min-w-0 flex-1 overflow-y-auto overflow-x-hidden ${
                  useFeedChrome
                    ? "px-0 pb-0 pt-0"
                    : `px-4 pb-28 pt-4 sm:px-5 md:pb-8 ${
                        isSearchPage
                          ? "pt-0 md:pt-0 lg:px-8 lg:py-0"
                          : "md:pt-6 lg:px-8 lg:py-8"
                      }`
                }`}
              >
                <div
                  className={`mx-auto w-full max-w-[430px] sm:max-w-[720px] ${
                    useFeedChrome ? "md:max-w-none" : "lg:max-w-[1180px]"
                  }`}
                >
                  {children}
                </div>
              </main>
            </div>
          </div>
        </div>

        <StudentMobileBottomNav />
      </div>
    </StudentNotificationsProvider>
  );
}
