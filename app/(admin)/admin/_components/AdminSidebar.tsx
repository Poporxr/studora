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
      className={`sidebar-link${active ? " active" : ""}`}
    >
      <span className="sidebar-link-icon">
        <Icon size={16} />
      </span>
      <span className="sidebar-link-label">{label}</span>
      {active ? <span className="sidebar-link-indicator" /> : null}
    </Link>
  );
}

export function AdminSidebar() {
  return (
    <aside className="admin-sidebar">
      <div className="sidebar-logo">
        <Link href="/admin/dashboard" className="sidebar-logo-link">
          <StudoraLogo compact className="sidebar-logo-mark" />
        </Link>
        <p className="sidebar-section-label sidebar-heading">Navigation</p>
      </div>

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
            <div className="user-role">Administrator</div>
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
