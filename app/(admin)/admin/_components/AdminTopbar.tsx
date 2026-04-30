"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, Home, Menu, Search } from "lucide-react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import { AdminNotificationsTrigger } from "./admin-notifications";
import {
  AdminAvatar,
  AdminProfileCard,
  type AdminSession,
} from "./AdminProfileCard";

interface AdminTopbarProps {
  user: AdminSession;
  onMenuOpen: () => void;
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

export function AdminTopbar({ user, onMenuOpen }: AdminTopbarProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <header className="flex h-[64px] shrink-0 items-center justify-between gap-4 border-b border-[#1a2640] bg-[#0b1120] px-5">
      <div className="flex items-center gap-2 md:hidden">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open admin navigation"
          className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-[#1a2640] bg-[#060d1a] text-[#7f94af] transition hover:border-indigo-500/30 hover:text-indigo-200"
        >
          <Menu size={16} />
        </button>
        <Link href="/admin/dashboard">
          <StudoraLogo compact className="h-8 w-auto text-slate-100" />
        </Link>
      </div>

      <Breadcrumb />

      <div className="group hidden w-[260px] items-center gap-2 rounded-[9px] border border-[#1a2640] bg-[#060d1a] px-3 py-[6px] text-[13px] transition focus-within:border-[rgba(99,102,241,0.35)] focus-within:shadow-[0_0_0_3px_rgba(99,102,241,0.08)] md:flex">
        <Search size={13} className="shrink-0 text-[#6f86a6]" />
        <input
          placeholder="Search..."
          className="flex-1 border-none bg-transparent text-[13px] text-[#d7e0ec] outline-none placeholder:text-[#6f86a6]"
        />
        <kbd className="rounded border border-[#1a2640] bg-[#0b1120] px-1.5 py-px font-mono text-[10px] text-[#7f94af]">
          Ctrl K
        </kbd>
      </div>

      <div className="flex items-center gap-2">
        <AdminNotificationsTrigger
          className="relative flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-[#1a2640] bg-[#060d1a] text-[#7f94af] transition hover:border-[rgba(99,102,241,0.3)] hover:bg-[rgba(99,102,241,0.08)] hover:text-[#a5b4fc]"
          iconClassName="h-[15px] w-[15px]"
          dotClassName="absolute right-[7px] top-[7px] h-[6px] w-[6px] rounded-full border-[1.5px] border-[#0b1120] bg-indigo-500"
        />

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            title={user.email}
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
            className="rounded-full outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1120]"
          >
            <AdminAvatar user={user} />
          </button>

          {profileOpen ? (
            <div className="absolute right-0 top-11 z-50">
              <AdminProfileCard
                user={user}
                onClose={() => setProfileOpen(false)}
              />
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
