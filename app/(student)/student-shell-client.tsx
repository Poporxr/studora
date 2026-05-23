"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { StudentDrawer } from "./student/_components/student-drawer";
import { StudentAccountDrawerProvider } from "./student/_components/student-account-drawer";
import { StudentMobileBottomNav } from "./student/_components/student-mobile-bottom-nav";
import {
  StudentNotificationsPanel,
  StudentNotificationsProvider,
} from "./student/_components/student-notifications";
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
  const mainRef = useRef<HTMLElement>(null);
  const previousPathnameRef = useRef(pathname);
  const isDashboardHome = pathname === "/student/home";
  const isDashboardSecondary = pathname.startsWith("/student/home/");
  const isSearchPage = pathname === "/student/search";
  const isPostPage = pathname.startsWith("/student/post/");
  const isPublicProfilePage =
    pathname === "/student/profile" || pathname.startsWith("/student/user-profile/");
  const useDashboardChrome = isDashboardHome || isDashboardSecondary;
  const useFeedChrome = useDashboardChrome || isPostPage || isPublicProfilePage;

  useEffect(() => {
    const previousPathname = previousPathnameRef.current;
    previousPathnameRef.current = pathname;

    const isHomeUploadPath = (value: string) =>
      value === "/student/home" || value === "/student/home/upload";

    if (isHomeUploadPath(previousPathname) && isHomeUploadPath(pathname)) {
      return;
    }

    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return (
    <StudentNotificationsProvider userId={user.id}>
      <StudentAccountDrawerProvider user={user}>
        <div className="h-dvh overflow-hidden bg-[var(--student-app-bg)] text-[var(--student-text)] transition-colors duration-300">
          <StudentDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
          <StudentNotificationsPanel />

          <div className="relative flex h-full w-full">
            <div className="relative flex h-full w-full flex-1 overflow-hidden border-0 bg-[var(--student-shell)] backdrop-blur-2xl transition-colors duration-300 md:border md:border-[var(--student-border)]">
              <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-px bg-gradient-to-r from-transparent via-[var(--student-border-strong)] to-transparent md:block" />

              <StudentSidebar user={user} />

              <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
                {useFeedChrome ? null : (
                  <StudentTopbar user={user} />
                )}

                <main
                  ref={mainRef}
                  className={`min-w-0 flex-1 overflow-y-auto overflow-x-hidden md:h-full ${
                    useFeedChrome
                      ? `px-0 pb-0 pt-0 ${useDashboardChrome ? "md:overflow-hidden" : ""}`
                      : `px-4 pb-28 pt-4 sm:px-5 md:pb-8 ${
                          isSearchPage
                            ? "pt-0 md:pt-0 lg:px-8 lg:py-0"
                            : "md:pt-6 lg:px-8 lg:py-8"
                        }`
                  }`}
                >
                  <div
                    className={`mx-auto w-full max-w-[430px] sm:max-w-[720px] ${
                      useFeedChrome ? "md:max-w-none md:h-full" : "lg:max-w-[1180px]"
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
      </StudentAccountDrawerProvider>
    </StudentNotificationsProvider>
  );
}
