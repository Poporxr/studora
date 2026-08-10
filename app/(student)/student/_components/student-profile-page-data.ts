import {
  Bell,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  LockKeyhole,
  Paperclip,
  ScrollText,
  ShieldCheck,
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
    href: "/student/settings/subscription",
    title: "Subscription",
    description: "Manage Sage plan, limits, and verification access",
    icon: CreditCard,
  },
  {
    href: "/student/settings/billing",
    title: "Billing",
    description: "View Paystack payments, invoices, and renewal dates",
    icon: CreditCard,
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
] as const;

export const studyItems = [
  {
    href: "/student/downloads",
    title: "Download History",
    description: "View your downloaded materials",
    icon: Download,
  },
  {
    href: "/student/clipped",
    title: "Clipped",
    description: "View your clipped materials and files",
    icon: Paperclip,
  },
  {
    href: "/student/settings/statistics",
    title: "Study Statistics",
    description: "Track your learning progress",
    icon: UserRound,
  },
] as const;

export const legalItems = [
  {
    href: "/student/settings/privacy-policy",
    title: "Privacy Policy",
    description: "How Studora handles account and product data",
    icon: ShieldCheck,
  },
  {
    href: "/student/settings/terms",
    title: "Terms of Service",
    description: "The rules for access, content, and product use",
    icon: ScrollText,
  },
  {
    href: "/student/settings/community-guidelines",
    title: "Community Guidelines",
    description: "Rules for uploads, conduct, and verification",
    icon: FileText,
  },
  {
    href: "/student/settings/cookies",
    title: "Cookie Policy",
    description: "Cookies, local storage, preferences, and analytics",
    icon: FileText,
  },
] as const;

export const statItems = [
  { value: "12", label: "Courses" },
  { value: "28", label: "Materials" },
  { value: "47", label: "Tools Used" },
] as const;
