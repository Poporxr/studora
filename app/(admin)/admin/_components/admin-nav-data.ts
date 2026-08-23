import {
  Bell,
  BookOpen,
  BookText,
  CreditCard,
  Building2,
  FileText,
  Flag,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Users,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  children?: Omit<AdminNavItem, "children" | "icon">[];
  disabled?: boolean;
};

export type AdminNavGroup = {
  label: string;
  items: AdminNavItem[];
};

export const adminNavGroups: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Community",
    items: [
      { href: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
      { href: "/admin/posts", label: "Posts", icon: MessageSquareText },
      { href: "/admin/reports", label: "Reports", icon: Flag },
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/account-appeals", label: "Account Appeals", icon: ShieldQuestion },
      { href: "/admin/waitlist", label: "Waitlist", icon: ListChecks },
    ],
  },
  {
    label: "Academics",
    items: [
      { href: "/admin/faculties", label: "Faculties", icon: Building2 },
      { href: "/admin/departments", label: "Departments", icon: Building2 },
      { href: "/admin/universities", label: "Universities", icon: Building2 },
      { href: "/admin/courses", label: "Courses", icon: BookOpen },
      { href: "/admin/resources", label: "Resources", icon: FolderOpen },
      { href: "/admin/submissions", label: "Submissions", icon: FileText },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/blog", label: "Blog", icon: BookText },
      {
        href: "/admin/updates",
        label: "Updates",
        icon: Bell,
        children: [
          { href: "/admin/updates", label: "All updates" },
          { href: "/admin/updates?compose=1", label: "Create update" },
          { href: "/admin/updates?status=DRAFT", label: "Drafts" },
          { href: "/admin/updates?status=SENT", label: "Sent" },
          { href: "/admin/updates?status=ARCHIVED", label: "Templates", disabled: true },
        ],
      },
      {
        href: "/admin/notifications",
        label: "Notifications",
        icon: Bell,
        children: [
          { href: "/admin/notifications", label: "Push controls" },
          { href: "/admin/updates?channel=PUSH", label: "Push broadcasts" },
          { href: "/admin/updates?compose=1", label: "Create broadcast" },
        ],
      },
    ],
  },
  {
    label: "AI & Tools",
    items: [{ href: "/admin/tools", label: "Tools", icon: Wrench }],
  },
  {
    label: "Business",
    items: [
      { href: "/admin/payments", label: "Payments", icon: CreditCard },
      {
        href: "/admin/plans",
        label: "Plans",
        icon: CreditCard,
      },
      {
        href: "/admin/subscriptions",
        label: "Subscriptions",
        icon: CreditCard,
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        href: "/admin/management",
        label: "Management",
        icon: ShieldCheck,
        disabled: true,
      },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function isAdminNavItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
