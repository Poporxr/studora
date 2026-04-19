import type { LucideIcon } from "lucide-react";
import {
  Sparkles,
  Calculator,
  BookOpenText,
  ClipboardCheck,
  MessageSquareText,
  ChartPie,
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
  accent: string;
  iconColor: string;
  border: string;
  icon: LucideIcon;
};

export const quickPicks: StudentToolsQuickPick[] = [
  {
    href: "/tools/gpa-calculator",
    label: "GPA Calculator",
    sub: "Calculate instantly",
    color: "bg-[linear-gradient(180deg,#d1fae5_0%,#a7f3d0_100%)]",
    iconColor: "text-emerald-600",
    icon: Calculator,
  },
  {
    href: "/tools/ai-note-summarizer",
    label: "AI Summarizer",
    sub: "Summarize notes",
    color: "bg-[linear-gradient(180deg,#ede9fe_0%,#ddd6fe_100%)]",
    iconColor: "text-violet-600",
    icon: Sparkles,
  },
  {
    href: "/tools/flashcard-generator",
    label: "Flashcards",
    sub: "Study with cards",
    color: "bg-[linear-gradient(180deg,#ffedd5_0%,#fed7aa_100%)]",
    iconColor: "text-orange-500",
    icon: BookOpenText,
  },
  {
    href: "/courses",
    label: "Past Questions",
    sub: "Practice & excel",
    color: "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)]",
    iconColor: "text-blue-600",
    icon: ClipboardCheck,
  },
];

export const toolFilters = ["All", "Academic", "AI Tools", "Study", "Planner"];

export const allTools: StudentToolsTool[] = [
  {
    href: "/tools/gpa-calculator",
    name: "GPA Calculator",
    desc: "Track your grades",
    tier: "free",
    accent: "bg-[linear-gradient(180deg,#d1fae5_0%,#a7f3d0_100%)]",
    iconColor: "text-emerald-600",
    border: "border-emerald-100",
    icon: Calculator,
  },
  {
    href: "/tools/ai-note-summarizer",
    name: "AI Note Summarizer",
    desc: "Summarize any text",
    tier: "pro",
    accent: "bg-[linear-gradient(180deg,#ede9fe_0%,#ddd6fe_100%)]",
    iconColor: "text-violet-600",
    border: "border-violet-100",
    icon: Sparkles,
  },
  {
    href: "/tools/pdf-chat",
    name: "PDF Chat",
    desc: "Chat with your PDFs",
    tier: "pro",
    accent: "bg-[linear-gradient(180deg,#dbeafe_0%,#bfdbfe_100%)]",
    iconColor: "text-blue-600",
    border: "border-blue-100",
    icon: MessageSquareText,
  },
  {
    href: "/tools/flashcard-generator",
    name: "Flashcard Generator",
    desc: "Turn notes into cards",
    tier: "free",
    accent: "bg-[linear-gradient(180deg,#ffedd5_0%,#fed7aa_100%)]",
    iconColor: "text-orange-500",
    border: "border-orange-100",
    icon: BookOpenText,
  },
  {
    href: "/tools/gpa-calculator",
    name: "CGPA Tracker",
    desc: "Visualize your progress",
    tier: "free",
    accent: "bg-[linear-gradient(180deg,#ccfbf1_0%,#99f6e4_100%)]",
    iconColor: "text-teal-600",
    border: "border-teal-100",
    icon: ChartPie,
  },
  {
    href: "/tools/quiz-generator",
    name: "Quiz Generator",
    desc: "Generate practice tests",
    tier: "pro",
    accent: "bg-[linear-gradient(180deg,#e0e7ff_0%,#c7d2fe_100%)]",
    iconColor: "text-indigo-600",
    border: "border-indigo-100",
    icon: ClipboardCheck,
  },
];
