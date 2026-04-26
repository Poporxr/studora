import type { LucideIcon } from "lucide-react";
import {
  Sparkles,
  Calculator,
  BookOpenText,
  ClipboardCheck,
  ClipboardPen,
  MessageSquareText,
  CalendarDays,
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
    href: "/student/tools/gpa-calculator",
    label: "GPA Calculator",
    sub: "Calculate instantly",
    color:
      "bg-[linear-gradient(180deg,#d1fae5_0%,#a7f3d0_100%)] dark:bg-[linear-gradient(180deg,rgba(16,185,129,0.18)_0%,rgba(16,185,129,0.08)_100%)]",
    iconColor: "text-emerald-600 dark:text-emerald-300",
    icon: Calculator,
  },
  {
    href: "/student/tools/ai-note-summarizer",
    label: "AI Summarizer",
    sub: "Summarize notes",
    color:
      "bg-[linear-gradient(180deg,#ede9fe_0%,#ddd6fe_100%)] dark:bg-[linear-gradient(180deg,rgba(99,102,241,0.2)_0%,rgba(99,102,241,0.1)_100%)]",
    iconColor: "text-violet-600 dark:text-indigo-200",
    icon: Sparkles,
  },
  {
    href: "/student/tools/flashcard-generator",
    label: "Flashcards",
    sub: "Study with cards",
    color:
      "bg-[linear-gradient(180deg,#ffedd5_0%,#fed7aa_100%)] dark:bg-[linear-gradient(180deg,rgba(245,158,11,0.18)_0%,rgba(245,158,11,0.08)_100%)]",
    iconColor: "text-orange-500 dark:text-amber-300",
    icon: BookOpenText,
  },
  {
    href: "/student/tools/past-questions-solver",
    label: "Past Solver",
    sub: "Solve questions",
    color:
      "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)] dark:bg-[linear-gradient(180deg,rgba(59,130,246,0.18)_0%,rgba(59,130,246,0.08)_100%)]",
    iconColor: "text-blue-600 dark:text-sky-300",
    icon: ClipboardCheck,
  },
  {
    href: "/student/tools/assignment-analyzer",
    label: "Assignment",
    sub: "Plan structure",
    color:
      "bg-[linear-gradient(180deg,#f5f3ff_0%,#ddd6fe_100%)] dark:bg-[linear-gradient(180deg,rgba(124,58,237,0.18)_0%,rgba(99,102,241,0.08)_100%)]",
    iconColor: "text-violet-600 dark:text-violet-200",
    icon: ClipboardPen,
  },
];

export const toolFilters = ["All", "Academic", "AI Tools", "Study", "Planner"] as const;

export const allTools: StudentToolsTool[] = [
  {
    href: "/student/tools/gpa-calculator",
    name: "GPA Calculator",
    desc: "Track your grades",
    tier: "free",
    categories: ["Academic"],
    accent:
      "bg-[linear-gradient(180deg,#d1fae5_0%,#a7f3d0_100%)] dark:bg-[linear-gradient(180deg,rgba(16,185,129,0.18)_0%,rgba(16,185,129,0.08)_100%)]",
    iconColor: "text-emerald-600 dark:text-emerald-300",
    border: "border-emerald-100 dark:border-emerald-500/15",
    icon: Calculator,
  },
  {
    href: "/student/tools/ai-note-summarizer",
    name: "AI Note Summarizer",
    desc: "Summarize any text",
    tier: "pro",
    categories: ["AI Tools", "Study"],
    accent:
      "bg-[linear-gradient(180deg,#ede9fe_0%,#ddd6fe_100%)] dark:bg-[linear-gradient(180deg,rgba(99,102,241,0.2)_0%,rgba(99,102,241,0.1)_100%)]",
    iconColor: "text-violet-600 dark:text-indigo-200",
    border: "border-violet-100 dark:border-indigo-500/15",
    icon: Sparkles,
  },
  {
    href: "/student/tools/pdf-chat",
    name: "PDF Chat",
    desc: "Chat with your PDFs",
    tier: "pro",
    categories: ["AI Tools", "Study"],
    accent:
      "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)] dark:bg-[linear-gradient(180deg,rgba(59,130,246,0.18)_0%,rgba(59,130,246,0.08)_100%)]",
    iconColor: "text-blue-600 dark:text-sky-300",
    border: "border-blue-100 dark:border-sky-500/15",
    icon: MessageSquareText,
  },
  {
    href: "/student/tools/flashcard-generator",
    name: "Flashcard Generator",
    desc: "Turn notes into cards",
    tier: "pro",
    categories: ["AI Tools", "Study"],
    accent:
      "bg-[linear-gradient(180deg,#ffedd5_0%,#fed7aa_100%)] dark:bg-[linear-gradient(180deg,rgba(245,158,11,0.18)_0%,rgba(245,158,11,0.08)_100%)]",
    iconColor: "text-orange-500 dark:text-amber-300",
    border: "border-orange-100 dark:border-amber-500/15",
    icon: BookOpenText,
  },
  {
    href: "/student/tools/timetable-planner",
    name: "Timetable Planner",
    desc: "Plan classes and study blocks",
    tier: "free",
    categories: ["Planner", "Academic"],
    accent:
      "bg-[linear-gradient(180deg,#dbeafe_0%,#c7d2fe_100%)] dark:bg-[linear-gradient(180deg,rgba(59,130,246,0.18)_0%,rgba(99,102,241,0.12)_100%)]",
    iconColor: "text-blue-600 dark:text-indigo-200",
    border: "border-blue-100 dark:border-indigo-500/15",
    icon: CalendarDays,
  },
  {
    href: "/student/tools/quiz-generator",
    name: "Quiz Generator",
    desc: "Generate practice tests",
    tier: "pro",
    categories: ["AI Tools", "Study", "Academic"],
    accent:
      "bg-[linear-gradient(180deg,#e0e7ff_0%,#c7d2fe_100%)] dark:bg-[linear-gradient(180deg,rgba(99,102,241,0.2)_0%,rgba(99,102,241,0.1)_100%)]",
    iconColor: "text-indigo-600 dark:text-indigo-200",
    border: "border-indigo-100 dark:border-indigo-500/15",
    icon: ClipboardCheck,
  },
  {
    href: "/student/tools/past-questions-solver",
    name: "Past Questions Solver",
    desc: "Solve exam questions",
    tier: "pro",
    categories: ["AI Tools", "Study", "Academic"],
    accent:
      "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)] dark:bg-[linear-gradient(180deg,rgba(59,130,246,0.18)_0%,rgba(59,130,246,0.08)_100%)]",
    iconColor: "text-blue-600 dark:text-sky-300",
    border: "border-blue-100 dark:border-sky-500/15",
    icon: ClipboardCheck,
  },
  {
    href: "/student/tools/assignment-analyzer",
    name: "Assignment Analyzer",
    desc: "Break down tasks and structure",
    tier: "pro",
    categories: ["AI Tools", "Study", "Academic"],
    accent:
      "bg-[linear-gradient(180deg,#f5f3ff_0%,#ddd6fe_100%)] dark:bg-[linear-gradient(180deg,rgba(124,58,237,0.18)_0%,rgba(99,102,241,0.08)_100%)]",
    iconColor: "text-violet-600 dark:text-violet-200",
    border: "border-violet-100 dark:border-violet-500/15",
    icon: ClipboardPen,
  },
];
