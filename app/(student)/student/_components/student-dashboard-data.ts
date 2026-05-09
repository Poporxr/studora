import {
  Calculator,
  ClipboardList,
  FolderOpen,
  Sparkles,
} from "lucide-react";

import { studentBlogArticles } from "./student-blog-data";

export const quickActions = [
  {
    key: "resources",
    href: "/student/courses",
    label: "Resources",
    description: "Browse materials",
    icon: FolderOpen,
    iconWrap:
      "bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-[var(--student-accent-border)]",
    iconCore: "bg-[var(--student-accent)]",
  },
  {
    key: "gpa",
    href: "/student/tools/gpa-calculator",
    label: "GPA",
    description: "Track results",
    icon: Calculator,
    iconWrap:
      "bg-[var(--student-surface-muted)] text-[var(--student-text)] ring-[var(--student-border)]",
    iconCore: "bg-[var(--student-text)]",
  },
  {
    key: "summarizer",
    href: "/student/tools/ai-note-summarizer",
    label: "Summarizer",
    description: "Summarize notes",
    icon: Sparkles,
    iconWrap:
      "bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-[var(--student-accent-border)]",
    iconCore: "bg-[var(--student-accent)]",
  },
  {
    key: "upload",
    href: "/student/courses/CMP201",
    label: "Past Qs",
    description: "Practice exams",
    icon: ClipboardList,
    iconWrap:
      "bg-[var(--student-surface-muted)] text-[var(--student-text)] ring-[var(--student-border)]",
    iconCore: "bg-[var(--student-text)]",
  },
] as const;

export const recentResources = [
  {
    href: "/student/courses/CMP201",
    code: "CMP 201",
    title: "Lecture Notes and Recursion Drill Pack",
    author: "Prof. A. Ibrahim",
    badge: "12 New",
    authorImageSrc: null,
  },
  {
    href: "/student/courses/MAT201",
    code: "MTH 205",
    title: "Past Questions and Worked Solutions",
    author: "Dr. R. Okafor",
    badge: "4 New",
    authorImageSrc: null,
  },
] as const;

export const updates = [
  {
    href: "/student/search",
    tag: "PLATFORM",
    time: "2 hours ago",
    title: "Mid-Semester timetable resources are now organized",
    body: "Find exam prep notes, guides, and supporting files faster from the resources hub.",
  },
  {
    href: "/student/search",
    tag: "RESOURCE",
    time: "Yesterday",
    title: "CMP 201 revision material updated",
    body: "A new recursion summary and binary tree practice set have been added for quick revision.",
  },
] as const;

export const articles = studentBlogArticles.slice(0, 3).map((article) => ({
  href: `/student/blog/${article.slug}`,
  tag: article.tag,
  title: article.title,
  meta: `${article.author.name} • ${article.readTime}`,
  imageSrc: article.imageSrc,
  imageTone: article.imageTone,
}));

export const todaySchedule = {
  dayLabel: "Today, Monday",
  summary: "You have 3 timetable items lined up today.",
  next: {
    title: "CMP 201 Lecture",
    courseCode: "CMP 201",
    time: "10:00 AM - 12:00 PM",
    status: "Starts in 35 mins",
    venue: "Room B12",
  },
  remainingCount: 2,
  items: [
    {
      title: "MTH 205 Tutorial",
      time: "1:00 PM - 2:00 PM",
      meta: "Tutorial Room 4",
    },
    {
      title: "Personal Revision Block",
      time: "7:00 PM - 8:30 PM",
      meta: "Created by you",
    },
  ],
};
