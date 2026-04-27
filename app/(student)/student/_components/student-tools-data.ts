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

export type StudentQuickTool = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  iconSurface: string;
  iconCore: string;
};

export type StudentToolItem = {
  href: string;
  label: string;
  description: string;
  badge: string;
  badgeTone: "free" | "pro";
  icon: LucideIcon;
  iconSurface: string;
  iconColor: string;
};

export const studentQuickTools: StudentQuickTool[] = [
  {
    href: "/student/tools/past-questions-solver",
    label: "Past Solver",
    description: "Solve questions",
    icon: ClipboardCheck,
    iconSurface: "bg-blue-50 ring-blue-100",
    iconCore: "bg-blue-600",
  },
  {
    href: "/student/tools/assignment-analyzer",
    label: "Assignment",
    description: "Plan structure",
    icon: ClipboardPen,
    iconSurface: "bg-violet-50 ring-violet-100",
    iconCore: "bg-violet-600",
  },
  {
    href: "/student/tools/ai-note-summarizer",
    label: "AI Summarizer",
    description: "Summarize notes",
    icon: Sparkles,
    iconSurface: "bg-indigo-50 ring-indigo-100",
    iconCore: "bg-indigo-600",
  },
  {
    href: "/student/tools/quiz-generator",
    label: "Quiz",
    description: "Practice tests",
    icon: ClipboardCheck,
    iconSurface: "bg-indigo-50 ring-indigo-100",
    iconCore: "bg-indigo-600",
  },
  {
    href: "/student/tools/flashcard-generator",
    label: "Flashcards",
    description: "Study with cards",
    icon: BookOpenText,
    iconSurface: "bg-amber-50 ring-amber-100",
    iconCore: "bg-amber-600",
  },
];

export const studentToolCategories = [
  "All",
  "Academic",
  "AI Tools",
  "Study",
  "Planner",
];

export const studentAllTools: StudentToolItem[] = [
  {
    href: "/student/tools/past-questions-solver",
    label: "Past Questions Solver",
    description: "Solve exam questions",
    badge: "Pro",
    badgeTone: "pro",
    icon: ClipboardCheck,
    iconSurface: "bg-blue-50",
    iconColor: "text-blue-600",
  },
  {
    href: "/student/tools/assignment-analyzer",
    label: "Assignment Analyzer",
    description: "Break down assignment structure",
    badge: "Pro",
    badgeTone: "pro",
    icon: ClipboardPen,
    iconSurface: "bg-violet-50",
    iconColor: "text-violet-600",
  },
  {
    href: "/student/tools/ai-note-summarizer",
    label: "AI Note Summarizer",
    description: "Summarize any text",
    badge: "Pro",
    badgeTone: "pro",
    icon: Sparkles,
    iconSurface: "bg-indigo-50",
    iconColor: "text-indigo-600",
  },
  {
    href: "/student/tools/quiz-generator",
    label: "Quiz Generator",
    description: "Generate practice tests",
    badge: "Pro",
    badgeTone: "pro",
    icon: ClipboardCheck,
    iconSurface: "bg-violet-50",
    iconColor: "text-violet-600",
  },
  {
    href: "/student/tools/flashcard-generator",
    label: "Flashcard Generator",
    description: "Turn notes into cards",
    badge: "Free",
    badgeTone: "free",
    icon: BookOpenText,
    iconSurface: "bg-amber-50",
    iconColor: "text-amber-600",
  },
  {
    href: "/student/tools/pdf-chat",
    label: "PDF Chat",
    description: "Chat with your PDFs",
    badge: "Pro",
    badgeTone: "pro",
    icon: MessageSquareText,
    iconSurface: "bg-blue-50",
    iconColor: "text-blue-600",
  },
  {
    href: "/student/tools/gpa-calculator",
    label: "GPA Calculator",
    description: "Track your grades",
    badge: "Free",
    badgeTone: "free",
    icon: Calculator,
    iconSurface: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
  {
    href: "/student/tools/timetable-planner",
    label: "Timetable Planner",
    description: "Plan classes and study blocks",
    badge: "Free",
    badgeTone: "free",
    icon: CalendarDays,
    iconSurface: "bg-indigo-50",
    iconColor: "text-indigo-600",
  },
];
