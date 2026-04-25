"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderOpen,
  FileText,
  Users,
  Bell,
  Wrench,
  CreditCard,
  Settings,
  ChevronDown,
  BookText,
} from "lucide-react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";

const mainLinks = [
  { href: "/admin/dashboard",   label: "Dashboard",   icon: LayoutDashboard },
  { href: "/admin/resources",   label: "Resources",   icon: FolderOpen },
  { href: "/admin/submissions", label: "Submissions", icon: FileText },
  { href: "/admin/users",       label: "Users",       icon: Users },
  { href: "/admin/blog",        label: "Blog",        icon: BookText },
  { href: "/admin/updates",     label: "Updates",     icon: Bell },
];

const mgmtLinks = [
  { href: "/admin/tools", label: "Tools",               icon: Wrench },
  { href: "/admin/plans", label: "Plans & Subscriptions", icon: CreditCard },
];

const sysLinks = [
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-2 pb-1 pt-4 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#4b6287]">
      {children}
    </p>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
}: {
  href: string;
  label: string;
  icon: React.ElementType;
}) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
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

      <span className="flex-1 truncate">{label}</span>

      {active && (
        <span className="h-[5px] w-[5px] shrink-0 rounded-full bg-indigo-500" />
      )}
    </Link>
  );
}

export function AdminSidebar() {
  return (
    <aside className="flex h-screen w-[264px] shrink-0 flex-col border-r border-[#1a2640] bg-[#0b1120]">
      {/* Logo */}
      <div className="flex shrink-0 items-center gap-2.5 border-b border-[#1a2640] px-4 py-4">
        <Link href="/admin/dashboard" className="flex items-center gap-2 min-w-0">
          <StudoraLogo compact className="h-8 w-auto text-slate-100" />
        </Link>
        <span className="ml-auto shrink-0 rounded-[5px] border border-[#28405f] bg-[#0d1929] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[#7f94af]">
          Admin
        </span>
      </div>

      {/* Nav */}
      <nav className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-3 pb-3">
        <SectionLabel>Main</SectionLabel>
        {mainLinks.map((l) => <NavLink key={l.href} {...l} />)}

        <SectionLabel>Management</SectionLabel>
        {mgmtLinks.map((l) => <NavLink key={l.href} {...l} />)}

        <SectionLabel>System</SectionLabel>
        {sysLinks.map((l) => <NavLink key={l.href} {...l} />)}
      </nav>

      {/* User row */}
      <div className="shrink-0 border-t border-[#1a2640] p-3">
        <div className="flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 transition hover:bg-[#0d1929]">
          <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-[rgba(99,102,241,0.2)] bg-gradient-to-br from-indigo-500 to-indigo-700 text-[11px] font-bold text-white">
            AD
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold leading-tight text-[#cbd5e1]">Admin</p>
            <p className="font-mono text-[10px] text-[#6f86a6]">Administrator</p>
          </div>
          <ChevronDown size={12} className="ml-auto shrink-0 text-[#6f86a6]" />
        </div>
      </div>
    </aside>
  );
}
