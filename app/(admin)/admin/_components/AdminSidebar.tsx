"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderOpen,
  FileText,
  Users,
  MessageSquare,
  Bell,
  Wrench,
  CreditCard,
  BarChart2,
  Settings,
  ScrollText,
  ChevronDown,
} from "lucide-react";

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
    <Link href={href} className={`sidebar-link${active ? " active" : ""}`}>
      <Icon size={15} />
      {label}
    </Link>
  );
}

export function AdminSidebar() {
  return (
    <aside className="admin-sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a2.5 2.5 0 0 1 0-5H20" />
          </svg>
        </div>
        <div className="sidebar-logo-text">
          <div className="name">Campus Resource</div>
          <div className="sub">Admin Panel</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <span className="sidebar-section-label">Main</span>
        {mainLinks.map((l) => (
          <NavLink key={l.href} {...l} />
        ))}

        <span className="sidebar-section-label">Management</span>
        {mgmtLinks.map((l) => (
          <NavLink key={l.href} {...l} />
        ))}

        <span className="sidebar-section-label">System</span>
        {sysLinks.map((l) => (
          <NavLink key={l.href} {...l} />
        ))}
      </nav>

      {/* Footer user */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">AD</div>
          <div className="sidebar-user-info">
            <div className="user-name">Admin</div>
            <div className="user-role">Super Administrator</div>
          </div>
          <ChevronDown
            size={13}
            style={{ color: "var(--text-muted)", marginLeft: "auto" }}
          />
        </div>
      </div>
    </aside>
  );
}
