import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpen,
  House,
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
    icon: House,
    match: ["/dashboard", "/blog"],
  },
  {
    href: "/resources",
    label: "Resources",
    icon: BookOpen,
    match: ["/resources", "/courses"],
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
