import {
  Bell,
  Bookmark,
  Download,
  FileText,
  GraduationCap,
  LockKeyhole,
  UserRound,
} from "lucide-react";

export const accountItems = [
  {
    href: "/student/settings/profile",
    title: "Personal Profile",
    description: "Photo, name, username, and bio",
    icon: UserRound,
  },
  {
    href: "/student/settings/academic",
    title: "Academic Profile",
    description: "University, faculty, department, level",
    icon: GraduationCap,
  },
  {
    href: "/student/settings/security",
    title: "Account & Security",
    description: "Email, password, providers",
    icon: LockKeyhole,
  },
  {
    href: "/student/settings/preferences",
    title: "Preferences",
    description: "Notifications, email, theme, feed",
    icon: Bell,
  },
  {
    href: "/student/settings/community-guidelines",
    title: "Community Guidelines",
    description: "Rules for uploads, conduct, and verification",
    icon: FileText,
  },
] as const;

export const studyItems = [
  {
    href: "/student/settings/downloads",
    title: "Download History",
    description: "View your downloaded materials",
    icon: Download,
  },
  {
    href: "/student/settings/saved",
    title: "Saved Items",
    description: "View your bookmarks and favorites",
    icon: Bookmark,
  },
  {
    href: "/student/settings/statistics",
    title: "Study Statistics",
    description: "Track your learning progress",
    icon: UserRound,
  },
] as const;

export const statItems = [
  { value: "12", label: "Courses" },
  { value: "28", label: "Materials" },
  { value: "47", label: "Tools Used" },
] as const;
