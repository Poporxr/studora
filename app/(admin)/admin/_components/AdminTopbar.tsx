"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Search, ChevronRight, Home } from "lucide-react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";

interface AdminTopbarProps {
  user: { name: string; email: string; role: string };
}

function Breadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  return (
    <nav className="hidden items-center gap-1.5 md:flex">
      <Home size={12} className="shrink-0 text-[#2d4060]" />
      {segments.map((seg, i) => {
        const isLast = i === segments.length - 1;
        const label = seg.charAt(0).toUpperCase() + seg.slice(1);
        return (
          <span key={seg} className="flex items-center gap-1.5">
            <ChevronRight size={11} className="text-[#1a2640]" />
            <span
              className={`text-[12px] font-medium ${
                isLast ? "text-indigo-300" : "text-[#7f94af]"
              }`}
            >
              {label}
            </span>
          </span>
        );
      })}
    </nav>
  );
}

export function AdminTopbar({ user }: AdminTopbarProps) {
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="flex h-[54px] shrink-0 items-center justify-between gap-4 border-b border-[#1a2640] bg-[#0b1120] px-5">
      {/* Mobile logo */}
      <div className="flex items-center md:hidden">
        <Link href="/admin/dashboard">
          <StudoraLogo compact className="h-8 w-auto text-slate-100" />
        </Link>
      </div>

      {/* Breadcrumb */}
      <Breadcrumb />

      {/* Search */}
      <div className="group hidden w-[260px] items-center gap-2 rounded-[9px] border border-[#1a2640] bg-[#060d1a] px-3 py-[6px] text-[13px] transition focus-within:border-[rgba(99,102,241,0.35)] focus-within:shadow-[0_0_0_3px_rgba(99,102,241,0.08)] md:flex">
        <Search size={13} className="shrink-0 text-[#6f86a6]" />
        <input
          placeholder="Search..."
          className="flex-1 border-none bg-transparent text-[13px] text-[#d7e0ec] outline-none placeholder:text-[#6f86a6]"
        />
        <kbd className="rounded border border-[#1a2640] bg-[#0b1120] px-1.5 py-px font-mono text-[10px] text-[#7f94af]">
          ⌘K
        </kbd>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        <button
          title="Notifications"
          className="relative flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-[#1a2640] bg-[#060d1a] text-[#7f94af] transition hover:border-[rgba(99,102,241,0.3)] hover:bg-[rgba(99,102,241,0.08)] hover:text-[#a5b4fc]"
        >
          <Bell size={15} strokeWidth={2} />
          <span className="absolute right-[7px] top-[7px] h-[6px] w-[6px] rounded-full border-[1.5px] border-[#0b1120] bg-indigo-500" />
        </button>

        <button
          title={user.email}
          className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[rgba(99,102,241,0.2)] bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-bold tracking-wide text-white shadow-[0_4px_14px_rgba(79,70,229,0.18)]"
        >
          {initials}
        </button>
      </div>
    </header>
  );
}
