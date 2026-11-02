"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { StudentDocumentProvider } from "./student/_components/student-document-provider";
import { StudentDrawer } from "./student/_components/student-drawer";
import { StudentAccountDrawerProvider } from "./student/_components/student-account-drawer";
import { StudentMobileBottomNav } from "./student/_components/student-mobile-bottom-nav";
import {
  StudentNotificationsPanel,
  StudentNotificationsProvider,
} from "./student/_components/student-notifications";
import { StudentChatsProvider } from "./student/_components/student-chats-provider";
import { StudentSidebar } from "./student/_components/student-sidebar";
import { StudentTopbar } from "./student/_components/student-topbar";

export type StudentSession = {
  id: string;
  name: string;
  email: string;
  imageUrl: string | null;
  department: string;
  level: string;
  role: string;
  subscriptionBadge?: boolean;
  subscriberCount: number;
  subscriptionCount: number;
  totalUploads: number;
  university: string;
  username: string;
  verified: boolean;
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
  const previousPathRef = useRef<string | null>(null);
  useEffect(() => {
    const entry = window.history.state?.studoraNavigation;
    if (entry?.path !== pathname) {
      window.history.replaceState({
        ...window.history.state,
        studoraNavigation: { path: pathname, canGoBack: previousPathRef.current !== null && previousPathRef.current !== pathname },
      }, "");
    }
    previousPathRef.current = pathname;
  }, [pathname]);
  const mainRef = useRef<HTMLElement>(null);
  const isDashboardHome = pathname === "/student/home";
  const isDashboardSecondary = pathname.startsWith("/student/home/");
  const isSettingsPage = pathname === "/student/settings" || pathname.startsWith("/student/settings/");
  const isCoursesPage = pathname === "/student/courses" || pathname.startsWith("/student/courses/");
  const isCourseDetailPage = pathname.startsWith("/student/courses/");
  const isFullHeightPage = isSettingsPage || isCourseDetailPage;
  const isSearchPage = pathname === "/student/search";
  const isUniversityPage = pathname.startsWith("/student/university/");
  const isPostPage = pathname.startsWith("/student/post/");
  const isBookmarksPage =
    pathname === "/student/bookmarks" || pathname.startsWith("/student/bookmarks/");
  const isPublicProfilePage =
    pathname === "/student/profile" || pathname.startsWith("/student/profile/connections") || pathname.startsWith("/student/user-profile/");
  const useDashboardChrome = isDashboardHome || isDashboardSecondary;
  const useFeedChrome =
    useDashboardChrome || isSearchPage || isUniversityPage || isPostPage || isBookmarksPage || isPublicProfilePage;

  useEffect(() => {
    if (window.localStorage.getItem("studora-theme")) return;
    window.dispatchEvent(new Event("studora-theme-change"));
  }, []);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return (
    <StudentNotificationsProvider userId={user.id}>
      <StudentChatsProvider key={user.id}>
      <StudentAccountDrawerProvider user={user}>
        <div className="h-dvh overflow-hidden bg-[var(--student-app-bg)] text-[var(--student-text)] transition-colors duration-300">
          <StudentDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
          <StudentNotificationsPanel />
          <StudentDocumentProvider />

          <div className="relative flex h-full w-full">
            <div className="relative flex h-full w-full flex-1 overflow-hidden border-0 bg-[var(--student-shell)] backdrop-blur-2xl transition-colors duration-300 md:border md:border-[var(--student-border)]">
              <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-px bg-slate-200/80 dark:bg-white/[0.06] md:block" />

              <StudentSidebar user={user} />

              <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
                {useFeedChrome || isSettingsPage || isCoursesPage ? null : (
                  <StudentTopbar user={user} />
                )}

                <main
                  ref={mainRef}
                  className={`min-w-0 flex-1 overflow-y-auto overflow-x-hidden md:h-full ${
                    isFullHeightPage ? "overflow-hidden !p-0" : isCoursesPage ? "!p-0" : useFeedChrome
                      ? `px-0 pb-0 pt-0 ${useDashboardChrome ? "md:overflow-hidden" : ""}`
                      : `px-3 pb-28 pt-4 sm:px-4 md:pb-8 ${
                          isSearchPage
                            ? "pt-0 md:pt-0 lg:px-5 lg:py-0"
                            : "md:pt-6 lg:px-5 lg:py-8"
                        }`
                  }`}
                >
                  <div
                    className={isFullHeightPage ? "h-full w-full" : isCoursesPage ? "w-full" : `mx-auto w-full max-w-[430px] sm:max-w-[720px] ${
                      useFeedChrome ? "md:max-w-none md:h-full" : "lg:max-w-[1180px]"
                    }`}
                  >
                    {children}
                  </div>
                </main>
              </div>
            </div>
          </div>

          {!isSettingsPage && !isCourseDetailPage && !isPublicProfilePage && !pathname.startsWith("/student/profile/") && <StudentMobileBottomNav />}
        </div>
      </StudentAccountDrawerProvider>
      </StudentChatsProvider>
    </StudentNotificationsProvider>
  );
}
