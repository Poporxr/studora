export const updateFilters = ["All", "Announcements", "Events", "New Materials"];

export const updateItems = [
  {
    id: "announcement-1",
    tag: "Announcement",
    title: "Mid-Semester Exam Timetable Released",
    body: "Check the updated timetable for 200 Level Computer Science students.",
    time: "2 hours ago",
    unread: true,
    tone: "announcement" as const,
  },
  {
    id: "material-1",
    tag: "New Material",
    title: "MAT 201 Past Questions Added",
    body: "10 new past questions with solutions are now available.",
    time: "Yesterday",
    unread: true,
    tone: "material" as const,
  },
  {
    id: "event-1",
    tag: "Event",
    title: "AI Study Workshop",
    body: "Learn how to study smarter with AI tools this Friday at 4:00 PM.",
    time: "Mar 28, 2024",
    unread: false,
    tone: "event" as const,
  },
  {
    id: "course-1",
    tag: "Course Update",
    title: "CSC 203 Lecture Notes Updated",
    body: "Week 5 notes and examples are now available in the course resource section.",
    time: "Mar 27, 2024",
    unread: false,
    tone: "course" as const,
  },
] as const;

export const toneClasses = {
  announcement: {
    pill: "bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-[var(--student-accent-border)]",
    strip: "bg-[radial-gradient(circle_at_top,rgba(29,155,240,0.2),transparent_60%)]",
  },
  material: {
    pill: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/15 dark:text-emerald-300",
    strip: "bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.2),transparent_60%)]",
  },
  event: {
    pill: "bg-amber-500/10 text-amber-600 ring-amber-500/15 dark:text-amber-300",
    strip: "bg-[radial-gradient(circle_at_top,rgba(245,158,11,0.18),transparent_60%)]",
  },
  course: {
    pill: "bg-sky-500/10 text-sky-600 ring-sky-500/15 dark:text-sky-300",
    strip: "bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.18),transparent_60%)]",
  },
} as const;
