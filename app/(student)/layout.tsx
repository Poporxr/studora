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
      <div className="h-screen overflow-hidden bg-[#f8fafc] text-[#0f172a] transition-colors duration-300">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.08),transparent_24%),radial-gradient(circle_at_84%_18%,rgba(79,70,229,0.05),transparent_22%)]" />
          <div className="absolute left-[-8rem] top-[-10rem] h-80 w-80 rounded-full bg-indigo-500/8 blur-[130px]" />
          <div className="absolute right-[-7rem] top-[14%] h-72 w-72 rounded-full bg-sky-400/5 blur-[120px]" />
        </div>

        <StudentDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <StudentNotificationsPanel />

        <div className="relative flex h-full w-full">
          <div className="relative flex h-full w-full flex-1 flex-col overflow-hidden border border-[#e2e8f0] bg-[rgba(248,250,252,0.94)] shadow-[0_0_0_1px_rgba(255,255,255,0.9),0_24px_64px_rgba(15,23,42,0.08)] backdrop-blur-2xl transition-colors duration-300">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#cbd5e1] to-transparent" />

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
