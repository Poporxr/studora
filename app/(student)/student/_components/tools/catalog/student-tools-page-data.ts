import type { LucideIcon } from "lucide-react";
import {
  BookOpenText,
  CalendarDays,
  Calculator,
  ClipboardCheck,
  ClipboardPen,
  MessageSquareText,
  Sparkles,
} from "lucide-react";

export type StudentToolsQuickPick = {
  href: string;
  label: string;
  sub: string;
  color: string;
  iconColor: string;
  icon: LucideIcon;
};

export type StudentToolsTool = {
  href: string;
  name: string;
  desc: string;
  tier: "free" | "pro";
  categories: Array<(typeof toolFilters)[number]>;
  accent: string;
  iconColor: string;
  border: string;
  icon: LucideIcon;
};

export const quickPicks: StudentToolsQuickPick[] = [
  {
    href: "/student/tools/pdf-chat",
    label: "Ask Sage",
    sub: "Ask questions from PDFs",
    color:
      "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)] dark:bg-[linear-gradient(180deg,rgba(59,130,246,0.18)_0%,rgba(59,130,246,0.08)_100%)]",
    iconColor: "text-blue-600 dark:text-sky-300",
    icon: MessageSquareText,
  },
  {
    href: "/student/tools/gpa-calculator",
    label: "GPA Calculator",
    sub: "Track grades easily",
    color:
      "bg-[linear-gradient(180deg,#d1fae5_0%,#a7f3d0_100%)] dark:bg-[linear-gradient(180deg,rgba(16,185,129,0.18)_0%,rgba(16,185,129,0.08)_100%)]",
    iconColor: "text-emerald-600 dark:text-emerald-300",
    icon: Calculator,
  },
];

export const toolFilters = ["All", "Academic", "AI Tools", "Study", "Planner"] as const;

export const allTools: StudentToolsTool[] = [
  {
    href: "/student/tools/pdf-chat",
    name: "Sage",
    desc: "Ask questions from PDFs",
    tier: "pro",
    categories: ["AI Tools", "Study"],
    accent:
      "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)] dark:bg-[linear-gradient(180deg,rgba(59,130,246,0.18)_0%,rgba(59,130,246,0.08)_100%)]",
    iconColor: "text-blue-600 dark:text-sky-300",
    border: "border-blue-100 dark:border-sky-500/15",
    icon: MessageSquareText,
  },
  {
    href: "/student/tools/gpa-calculator",
    name: "GPA Calculator",
    desc: "Track grades easily",
    tier: "free",
    categories: ["Academic"],
    accent:
      "bg-[linear-gradient(180deg,#d1fae5_0%,#a7f3d0_100%)] dark:bg-[linear-gradient(180deg,rgba(16,185,129,0.18)_0%,rgba(16,185,129,0.08)_100%)]",
    iconColor: "text-emerald-600 dark:text-emerald-300",
    border: "border-emerald-100 dark:border-emerald-500/15",
    icon: Calculator,
  },
  {
    href: "/student/tools/timetable-planner",
    name: "Timetable Planner",
    desc: "Plan classes and study",
    tier: "free",
    categories: ["Planner", "Academic"],
    accent:
      "bg-[linear-gradient(180deg,#dbeafe_0%,#c7d2fe_100%)] dark:bg-[linear-gradient(180deg,rgba(59,130,246,0.18)_0%,rgba(29,155,240,0.12)_100%)]",
    iconColor: "text-blue-600 dark:text-[var(--student-accent)]",
    border: "border-blue-100 dark:border-[var(--student-accent-border)]/15",
    icon: CalendarDays,
  },
];
