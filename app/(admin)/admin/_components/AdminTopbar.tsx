"use client";

import { Bell, Search } from "lucide-react";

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
      {/* Search */}
      <div className="topbar-search">
        <Search
          size={14}
          style={{ color: "var(--text-muted)", flexShrink: 0 }}
        />
        <input placeholder="Search users, resources, tools..." />
        <span className="topbar-kbd">⌘K</span>
      </div>

      {/* Right */}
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
