"use client";

import type { ReactNode } from "react";
import { useState } from "react";

import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";
import type { AdminSession } from "./AdminProfileCard";

type AdminShellProps = {
  children: ReactNode;
  user: AdminSession;
};

export function AdminShell({ children, user }: AdminShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#060d1a] font-admin text-slate-200">
      <AdminSidebar
        user={user}
        mobileOpen={sidebarOpen}
        onMobileClose={() => setSidebarOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AdminTopbar user={user} onMenuOpen={() => setSidebarOpen(true)} />
        <main className="no-scrollbar flex-1 overflow-y-auto overflow-x-hidden px-4 pb-10 pt-5 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
