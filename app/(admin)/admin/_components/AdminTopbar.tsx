"use client";

import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";

interface AdminTopbarProps {
  user: { name: string; email: string; role: string };
}

export function AdminTopbar({ user }: AdminTopbarProps) {
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="flex h-[60px] shrink-0 items-center justify-between gap-4 border-b border-[#233247] bg-[rgba(15,23,42,0.92)] px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center lg:hidden">
        <Link href="/admin/dashboard" className="inline-flex items-center">
          <StudoraLogo compact className="h-[34px] w-auto text-slate-100" />
        </Link>
      </div>

      <div className="hidden w-[340px] items-center gap-2.5 rounded-[10px] border border-[#233247] bg-[#111827] px-3.5 py-[7px] text-[13px] text-slate-400 transition focus-within:border-indigo-500/24 focus-within:shadow-[0_0_0_4px_rgba(99,102,241,0.1)] md:flex">
        <Search size={14} className="shrink-0 text-slate-500" />
        <input
          placeholder="Search users, resources, tools..."
          className="flex-1 border-none bg-transparent text-[13px] text-slate-100 outline-none placeholder:text-slate-400"
        />
        <span className="rounded border border-[#233247] bg-[#0f172a] px-[5px] py-px font-mono text-[11px] text-slate-500">
          ⌘K
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#233247] bg-[#111827] text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-400"
          title="Notifications"
        >
          <Bell size={15} />
          <span className="absolute right-[7px] top-[7px] h-1.5 w-1.5 rounded-full border-[1.5px] border-[#111827] bg-indigo-500" />
        </button>
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full border border-indigo-500/15 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-semibold tracking-[0.02em] text-slate-100 shadow-[0_10px_24px_rgba(79,70,229,0.18)]"
          title={user.email}
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
