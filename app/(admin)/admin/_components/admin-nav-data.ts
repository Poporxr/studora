import {
  Bell,
  BookOpen,
  BookText,
  CreditCard,
  FileText,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  Settings,
  Users,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
};

export const adminMainLinks: AdminNavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/courses", label: "Courses", icon: BookOpen },
  { href: "/admin/resources", label: "Resources", icon: FolderOpen },
  { href: "/admin/submissions", label: "Submissions", icon: FileText },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/waitlist", label: "Waitlist", icon: ListChecks },
  { href: "/admin/blog", label: "Blog", icon: BookText },
  { href: "/admin/updates", label: "Updates", icon: Bell },
];

export const adminManagementLinks: AdminNavItem[] = [
  { href: "/admin/tools", label: "Tools", icon: Wrench },
  {
    href: "/admin/plans",
    label: "Plans & Subscriptions",
    icon: CreditCard,
    disabled: true,
  },
];

export const adminSystemLinks: AdminNavItem[] = [
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function isAdminNavItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
