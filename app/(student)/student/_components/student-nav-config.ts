import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Combine,
  House,
  Sparkles,
  UserRound,
} from "lucide-react";

const STUDENT_BASE_PATH = "/student";

export type StudentNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  match: string[];
  showIndicator?: boolean;
};

export const studentNavItems: StudentNavItem[] = [
  {
    href: `${STUDENT_BASE_PATH}/dashboard`,
    label: "Dashboard",
    icon: House,
    match: [`${STUDENT_BASE_PATH}/dashboard`],
  },
  {
    href: `${STUDENT_BASE_PATH}/courses`,
    label: "Resources",
    icon: Combine,
    match: [
      `${STUDENT_BASE_PATH}/resources`,
      `${STUDENT_BASE_PATH}/resource`,
      `${STUDENT_BASE_PATH}/courses`,
    ],
  },
  {
    href: `${STUDENT_BASE_PATH}/tools`,
    label: "Tools",
    icon: Sparkles,
    match: [`${STUDENT_BASE_PATH}/tools`],
  },
  {
    href: `${STUDENT_BASE_PATH}/updates`,
    label: "Updates",
    icon: Bell,
    match: [`${STUDENT_BASE_PATH}/updates`],
    showIndicator: true,
  },
  {
    href: `${STUDENT_BASE_PATH}/profile`,
    label: "Profile",
    icon: UserRound,
    match: [`${STUDENT_BASE_PATH}/profile`],
  },
];

export function isStudentNavItemActive(pathname: string, item: StudentNavItem) {
  return item.match.some(
    (match) => pathname === match || pathname.startsWith(`${match}/`),
  );
}
