import {
  Bell,
  Bookmark,
  Download,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react";

export const accountItems = [
  {
    href: "/student/settings/edit",
    title: "Edit Profile",
    description: "Update your personal information",
    icon: UserRound,
  },
  {
    href: "/student/settings/security",
    title: "Change Password",
    description: "Keep your account secure",
    icon: LockKeyhole,
  },
  {
    href: "/student/settings/notifications",
    title: "Notification Settings",
    description: "Manage your preferences",
    icon: Bell,
  },
  {
    href: "/student/settings/privacy",
    title: "Privacy & Security",
    description: "Control your data",
    icon: ShieldCheck,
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
