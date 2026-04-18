"use client";

import type { ReactNode } from "react";
import { useState } from "react";

import { StudentDrawer } from "./_components/student-drawer";
import { StudentMobileBottomNav } from "./_components/student-mobile-bottom-nav";
import {
  StudentNotificationsPanel,
  StudentNotificationsProvider,
} from "./_components/student-notifications";
import { StudentSidebar } from "./_components/student-sidebar";
import { StudentTopbar } from "./_components/student-topbar";

export default function StudentLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <StudentNotificationsProvider>
      <div className="h-screen overflow-hidden bg-[#edf2ff] text-slate-950 transition-colors duration-300 dark:bg-[#04050b] dark:text-[#f8f7ff]">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.10),transparent_28%),radial-gradient(circle_at_82%_18%,rgba(99,102,241,0.08),transparent_24%),radial-gradient(circle_at_50%_100%,rgba(217,70,239,0.06),transparent_24%)] dark:bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.12),transparent_28%),radial-gradient(circle_at_82%_18%,rgba(99,102,241,0.10),transparent_22%),radial-gradient(circle_at_50%_100%,rgba(217,70,239,0.08),transparent_24%)]" />
          <div className="absolute left-[-8rem] top-[-10rem] h-80 w-80 rounded-full bg-violet-500/12 blur-[130px] dark:bg-violet-700/14" />
          <div className="absolute right-[-7rem] top-[14%] h-72 w-72 rounded-full bg-sky-400/8 blur-[120px] dark:bg-indigo-500/10" />
          <div className="absolute bottom-[-12rem] left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-fuchsia-400/8 blur-[150px] dark:bg-fuchsia-500/10" />
        </div>

        <StudentDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <StudentNotificationsPanel />

        <div className="relative flex h-full w-full">
          <div className="relative flex h-full w-full flex-1 flex-col overflow-hidden border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.88),rgba(245,247,255,0.82))] shadow-[0_0_0_1px_rgba(255,255,255,0.55),0_40px_120px_rgba(15,23,42,0.10)] backdrop-blur-2xl transition-colors duration-300 dark:bg-[linear-gradient(180deg,#060713_0%,#080914_38%,#05060f_100%)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_40px_140px_rgba(2,6,23,0.86)]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-300/80 to-transparent dark:via-white/20" />

            <StudentTopbar onMenuOpen={() => setDrawerOpen(true)} />

            <div className="relative flex min-h-0 flex-1 overflow-hidden">
              <StudentSidebar />

              <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-28 pt-4 sm:px-5 md:pb-8 md:pt-6 lg:px-8 lg:py-8">
                <div className="mx-auto w-full max-w-[430px] sm:max-w-[720px] lg:max-w-[1180px]">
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
