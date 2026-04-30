"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import {
  adminMainLinks,
  adminManagementLinks,
  adminSystemLinks,
  isAdminNavItemActive,
  type AdminNavItem,
} from "./admin-nav-data";
import {
  AdminAvatar,
  AdminProfileCard,
  type AdminSession,
} from "./AdminProfileCard";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-2 pb-1 pt-4 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#4b6287]">
      {children}
    </p>
  );
}

function NavLink({
  item,
  onNavigate,
}: {
  item: AdminNavItem;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const active = isAdminNavItemActive(pathname, item.href);
  const Icon = item.icon;

  if (item.disabled) {
    return (
      <button
        type="button"
        disabled
        className="group flex cursor-not-allowed items-center gap-2.5 rounded-[10px] border border-transparent px-2.5 py-2 text-[13px] font-medium text-[#526987]"
      >
        <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] border border-transparent bg-[#0d1929] text-[#526987]">
          <Icon size={14} strokeWidth={2} />
        </span>
        <span className="flex-1 truncate text-left">{item.label}</span>
        <span className="rounded-full border border-[#1a2640] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#6f86a6]">
          Soon
        </span>
      </button>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-[13px] font-medium transition-all ${
        active
          ? "border-[rgba(99,102,241,0.24)] bg-[rgba(99,102,241,0.12)] text-[#c7d2fe]"
          : "border-transparent text-[#8fa3bf] hover:border-[#1a2640] hover:bg-[#0d1929] hover:text-[#d7e0ec]"
      }`}
    >
      {/* Icon pill */}
      <span
        className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] border transition-all ${
          active
            ? "border-[rgba(99,102,241,0.28)] bg-[rgba(99,102,241,0.16)] text-[#a5b4fc]"
            : "border-transparent bg-[#0d1929] text-[#6f86a6] group-hover:border-[#1a2640] group-hover:text-[#cbd5e1]"
        }`}
      >
        <Icon size={14} strokeWidth={2} />
      </span>

      <span className="flex-1 truncate">{item.label}</span>

      {active && (
        <span className="h-[5px] w-[5px] shrink-0 rounded-full bg-indigo-500" />
      )}
    </Link>
  );
}

export function AdminSidebar({
  mobileOpen,
  onMobileClose,
  user,
}: {
  mobileOpen: boolean;
  onMobileClose: () => void;
  user: AdminSession;
}) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Close admin navigation"
        onClick={onMobileClose}
        className={`fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm transition lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[264px] shrink-0 flex-col border-r border-[#1a2640] bg-[#0b1120] transition-transform duration-200 lg:static lg:z-auto lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
      {/* Logo */}
      <div className="flex shrink-0 items-center gap-2.5 border-b border-[#1a2640] px-4 py-4">
        <Link
          href="/admin/dashboard"
          onClick={onMobileClose}
          className="flex items-center gap-2 min-w-0"
        >
          <StudoraLogo compact className="h-8 w-auto text-slate-100" />
        </Link>
        <span className="ml-auto shrink-0 rounded-[5px] border border-[#28405f] bg-[#0d1929] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[#7f94af]">
          Admin
        </span>
        <button
          type="button"
          onClick={onMobileClose}
          className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#1a2640] text-slate-500 transition hover:text-slate-200 lg:hidden"
          aria-label="Close sidebar"
        >
          <X size={14} />
        </button>
      </div>

      {/* Nav */}
      <nav className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-3 pb-3">
        <SectionLabel>Main</SectionLabel>
        <div className="space-y-1.5">
          {adminMainLinks.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onMobileClose} />
          ))}
        </div>

        <SectionLabel>Management</SectionLabel>
        <div className="space-y-1.5">
          {adminManagementLinks.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onMobileClose} />
          ))}
        </div>

        <SectionLabel>System</SectionLabel>
        <div className="space-y-1.5">
          {adminSystemLinks.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onMobileClose} />
          ))}
        </div>
      </nav>

      {/* User row */}
      <div className="relative shrink-0 border-t border-[#1a2640] p-3">
        {profileOpen ? (
          <div className="absolute bottom-[72px] left-3 right-3">
            <AdminProfileCard user={user} onClose={() => setProfileOpen(false)} />
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => setProfileOpen((open) => !open)}
          className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left transition hover:bg-[#0d1929]"
          aria-expanded={profileOpen}
        >
          <AdminAvatar user={user} />
          <div className="min-w-0">
            <p className="text-[12px] font-semibold leading-tight text-[#cbd5e1]">
              {user.name}
            </p>
            <p className="font-mono text-[10px] text-[#6f86a6]">Administrator</p>
          </div>
          <ChevronDown size={12} className="ml-auto shrink-0 text-[#6f86a6]" />
        </button>
      </div>
    </aside>
    </>
  );
}
