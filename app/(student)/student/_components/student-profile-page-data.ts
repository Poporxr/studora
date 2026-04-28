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
    href: "/student/profile/edit",
    title: "Edit Profile",
    description: "Update your personal information",
    icon: UserRound,
  },
  {
    href: "/student/profile/security",
    title: "Change Password",
    description: "Keep your account secure",
    icon: LockKeyhole,
  },
  {
    href: "/student/profile/notifications",
    title: "Notification Settings",
    description: "Manage your preferences",
    icon: Bell,
  },
  {
    href: "/student/profile/privacy",
    title: "Privacy & Security",
    description: "Control your data",
    icon: ShieldCheck,
  },
] as const;

export const studyItems = [
  {
    href: "/student/profile/downloads",
    title: "Download History",
    description: "View your downloaded materials",
    icon: Download,
  },
  {
    href: "/student/profile/saved",
    title: "Saved Items",
    description: "View your bookmarks and favorites",
    icon: Bookmark,
  },
  {
    href: "/student/profile/statistics",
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
