import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpen,
  LayoutDashboard,
  Sparkles,
  UserRound,
} from "lucide-react";

export type StudentNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  match: string[];
  showIndicator?: boolean;
};

export const studentNavItems: StudentNavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: ["/dashboard", "/blog", "/resources"],
  },
  {
    href: "/courses",
    label: "Courses",
    icon: BookOpen,
    match: ["/courses"],
  },
  {
    href: "/tools",
    label: "Tools",
    icon: Sparkles,
    match: ["/tools"],
  },
  {
    href: "/updates",
    label: "Updates",
    icon: Bell,
    match: ["/updates"],
    showIndicator: true,
  },
  {
    href: "/profile",
    label: "Profile",
    icon: UserRound,
    match: ["/profile"],
  },
];

export function isStudentNavItemActive(pathname: string, item: StudentNavItem) {
  return item.match.some(
    (match) => pathname === match || pathname.startsWith(`${match}/`),
  );
}
