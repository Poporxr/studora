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
} from "lucide-react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";

const mainLinks = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/resources", label: "Resources", icon: FolderOpen },
  { href: "/admin/submissions", label: "Submissions", icon: FileText },
  { href: "/admin/users", label: "Users", icon: Users },
  // { href: "/admin/posts", label: "Posts", icon: MessageSquare },
  { href: "/admin/updates", label: "Updates", icon: Bell },
];

const mgmtLinks = [
  { href: "/admin/tools", label: "Tools", icon: Wrench },
  { href: "/admin/plans", label: "Plans & Subscriptions", icon: CreditCard },
  // { href: "/admin/analytics", label: "Analytics", icon: BarChart2 },
];

const sysLinks = [
  { href: "/admin/settings", label: "Settings", icon: Settings },
  // { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
];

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
      className={`flex items-center gap-2.5 rounded-[12px] border px-3 py-2.5 text-[14px] font-medium transition ${
        active
          ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-400"
          : "border-transparent text-slate-400 hover:border-[#233247] hover:bg-[#1e293b] hover:text-slate-100"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border bg-[#0f172a] transition ${
          active
            ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-200"
            : "border-transparent text-slate-400"
        }`}
      >
        <Icon size={16} />
      </span>
      <span className="flex-1">{label}</span>
      {active ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" /> : null}
    </Link>
  );
}

export function AdminSidebar() {
  return (
    <aside className="relative z-[1] hidden h-full w-[280px] shrink-0 flex-col overflow-hidden rounded-l-[24px] border border-r-0 border-[#233247] bg-[#111827] lg:flex">
      <div className="flex shrink-0 flex-col gap-[18px] px-[18px] pb-2 pt-5">
        <Link href="/admin/dashboard" className="inline-flex items-center">
          <StudoraLogo compact className="h-9 w-auto text-slate-100" />
        </Link>
        <p className="px-2 pt-[10px] font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
          Navigation
        </p>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4">
        <span className="px-2 pt-[10px] font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
          Main
        </span>
        {mainLinks.map((l) => (
          <NavLink key={l.href} {...l} />
        ))}

        <span className="px-2 pt-[10px] font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
          Management
        </span>
        {mgmtLinks.map((l) => (
          <NavLink key={l.href} {...l} />
        ))}

        <span className="px-2 pt-[10px] font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
          System
        </span>
        {sysLinks.map((l) => (
          <NavLink key={l.href} {...l} />
        ))}
      </nav>

      <div className="shrink-0 border-t border-[#233247] p-3">
        <div className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 transition hover:bg-[#1e293b]">
          <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-indigo-500/20 bg-gradient-to-br from-violet-500/90 to-violet-900/90 text-[11px] font-semibold text-white">
            AD
          </div>
          <div>
            <div className="text-[12px] font-medium leading-[1.3] text-slate-100">
              Admin
            </div>
            <div className="font-mono text-[10px] text-slate-500">
              Administrator
            </div>
          </div>
          <ChevronDown
            size={13}
            className="ml-auto text-slate-500"
          />
        </div>
      </div>
    </aside>
  );
}
