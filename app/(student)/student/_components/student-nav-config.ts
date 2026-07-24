import type { LucideIcon } from "lucide-react";
import {
  Bookmark,
  Combine,
  House,
  Paperclip,
  Search,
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
    href: `${STUDENT_BASE_PATH}/home`,
    label: "Home",
    icon: House,
    match: [`${STUDENT_BASE_PATH}/home`],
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
    href: `${STUDENT_BASE_PATH}/sage`,
    label: "Sage",
    icon: Sparkles,
    match: [`${STUDENT_BASE_PATH}/sage`, `${STUDENT_BASE_PATH}/tools`],
  },
  {
    href: `${STUDENT_BASE_PATH}/bookmarks`,
    label: "Bookmarks",
    icon: Bookmark,
    match: [`${STUDENT_BASE_PATH}/bookmarks`],
  },
  {
    href: `${STUDENT_BASE_PATH}/clipped`,
    label: "Clipped",
    icon: Paperclip,
    match: [`${STUDENT_BASE_PATH}/clipped`],
  },
  {
    href: `${STUDENT_BASE_PATH}/search`,
    label: "Search",
    icon: Search,
    match: [`${STUDENT_BASE_PATH}/search`],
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
