import {
  BarChart3,
  BookOpen,
  CheckSquare,
  Clock3,
  Download,
  Flame,
  Sparkles,
  Target,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type StudentStatisticMetric = {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone: string;
};

export type StudentWeeklyActivity = {
  day: string;
  hours: number;
};

export type StudentCourseProgressStat = {
  code: string;
  title: string;
  progress: number;
  resourcesOpened: number;
  averageScore: number;
};

export type StudentToolUsageStat = {
  label: string;
  value: number;
  detail: string;
};

export const studentStatisticMetrics: StudentStatisticMetric[] = [
  {
    label: "Study hours",
    value: "32.4",
    detail: "this week",
    icon: Clock3,
    tone: "bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-[var(--student-accent-border)]",
  },
  {
    label: "Quiz average",
    value: "78%",
    detail: "saved sessions",
    icon: Target,
    tone: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  },
  {
    label: "Resources used",
    value: "47",
    detail: "opened/downloaded",
    icon: Download,
    tone: "bg-sky-50 text-sky-600 ring-sky-100",
  },
  {
    label: "Tools used",
    value: "18",
    detail: "AI + study tools",
    icon: Sparkles,
    tone: "bg-violet-50 text-violet-600 ring-violet-100",
  },
];

export const studentWeeklyActivity: StudentWeeklyActivity[] = [
  { day: "Mon", hours: 3.2 },
  { day: "Tue", hours: 4.1 },
  { day: "Wed", hours: 5.0 },
  { day: "Thu", hours: 6.2 },
  { day: "Fri", hours: 4.8 },
  { day: "Sat", hours: 1.3 },
  { day: "Sun", hours: 2.8 },
];

export const studentCourseProgressStats: StudentCourseProgressStat[] = [
  {
    code: "CMP 201",
    title: "Data Structures & Algorithms",
    progress: 65,
    resourcesOpened: 12,
    averageScore: 80,
  },
  {
    code: "CSC 203",
    title: "Database Management Systems",
    progress: 40,
    resourcesOpened: 8,
    averageScore: 58,
  },
  {
    code: "GST 101",
    title: "Use of English",
    progress: 90,
    resourcesOpened: 15,
    averageScore: 100,
  },
  {
    code: "MAT 201",
    title: "Discrete Mathematics",
    progress: 30,
    resourcesOpened: 6,
    averageScore: 60,
  },
];

export const studentToolUsageStats: StudentToolUsageStat[] = [
  {
    label: "AI summaries",
    value: 9,
    detail: "generated",
  },
  {
    label: "Sage sessions",
    value: 4,
    detail: "saved",
  },
  {
    label: "Quizzes",
    value: 7,
    detail: "attempted",
  },
  {
    label: "Timetable blocks",
    value: 14,
    detail: "planned",
  },
];

export const studentStudyStreak = {
  current: "5 days",
  best: "12 days",
  lastActive: "Today",
  icon: Flame,
};

export const studentStatisticHighlights = [
  {
    label: "Strongest course",
    value: "GST 101",
    detail: "90% progress and strong Sage revision",
    icon: BookOpen,
  },
  {
    label: "Needs attention",
    value: "CSC 203",
    detail: "review normalization and schema design",
    icon: BarChart3,
  },
  {
    label: "Next target",
    value: "3 Sage reviews",
    detail: "complete this week to improve recall",
    icon: CheckSquare,
  },
];
