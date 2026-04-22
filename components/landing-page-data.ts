import {
  CalendarDays,
  FolderKanban,
  Sparkles,
} from "lucide-react";

export const landingValueProps = [
  {
    title: "AI study tools",
    description: "Generate quizzes, flashcards, and note summaries without leaving your workspace.",
    icon: Sparkles,
    tone: "bg-[var(--student-accent-soft)] text-[var(--student-accent)]",
  },
  {
    title: "Course resources",
    description: "Keep lecturer notes, student uploads, and revision material organized in one place.",
    icon: FolderKanban,
    tone: "bg-cyan-500/10 text-cyan-700",
  },
  {
    title: "Weekly planning",
    description: "Plan your study week with a timetable that stays clear on both desktop and mobile.",
    icon: CalendarDays,
    tone: "bg-emerald-500/10 text-emerald-700",
  },
] as const;

export const landingProductPoints = [
  "Course organization that feels clean instead of cluttered",
  "Fast access to tools students actually use every week",
  "One consistent workspace across dashboard, resources, and planning",
] as const;

export const landingStats = [
  { label: "Built for", value: "Students" },
  { label: "Core flow", value: "Study + plan" },
  { label: "Experience", value: "Calm UI" },
] as const;
