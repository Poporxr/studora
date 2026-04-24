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
    <header className="admin-topbar">
      <div className="topbar-brand">
        <Link href="/admin/dashboard" className="topbar-logo-link">
          <StudoraLogo compact className="topbar-logo-mark" />
        </Link>
      </div>

      <div className="topbar-search">
        <Search
          size={14}
          style={{ color: "var(--text-muted)", flexShrink: 0 }}
        />
        <input placeholder="Search users, resources, tools..." />
        <span className="topbar-kbd">⌘K</span>
      </div>

      <div className="topbar-right">
        <button className="topbar-icon-btn" title="Notifications">
          <Bell size={15} />
          <span className="notif-dot" />
        </button>
        <div className="topbar-avatar" title={user.email}>
          {initials}
        </div>
      </div>
    </header>
  );
}
