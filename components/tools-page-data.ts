import {
  CalendarDays,
  Calculator,
  History,
  LineChart,
  MessageSquareText,
  Save,
} from "lucide-react";

export const tools = [
  {
    id: "sage",
    name: "Sage",
    eyebrow: "AI Study",
    icon: MessageSquareText,
    tone: "bg-sky-50 text-sky-700 ring-1 ring-sky-100",
    description:
      "Ask focused questions about notes, documents, posts, bookmarks, handouts, lecture slides, and reading materials.",
    howToUse:
      "Open Sage from a document, post, bookmark, or blank chat, ask a clear study question, and continue from saved chat history.",
    features: [
      "The only billable AI assistant in Studora",
      "Paid context for documents, posts, and bookmarks",
      "Plan limits, credits, and chat retention built around Sage",
    ],
  },
  {
    id: "gpa-calculator",
    name: "GPA Calculator",
    eyebrow: "Academic",
    icon: Calculator,
    tone: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
    description:
      "Calculate GPA instantly, test course outcomes before results land, and keep a cleaner view of academic progress.",
    howToUse:
      "Add your courses, units, and grades, then adjust values to see how your semester average moves before final submission.",
    features: [
      "Instant semester GPA calculation",
      "Grade-by-grade what-if planning",
      "Progress views that make academic standing easier to track",
    ],
  },
  {
    id: "timetable-planner",
    name: "Timetable Planner",
    eyebrow: "Planner",
    icon: CalendarDays,
    tone: "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100",
    description:
      "Keep classes, study blocks, and personal routines in one organized weekly view that still feels light to use.",
    howToUse:
      "Build your weekly schedule, edit activity blocks, save the timetable, and keep your study routine visible across the week.",
    features: [
      "Class and study block planning",
      "Saved timetable state for ongoing use",
      "A clearer weekly structure for consistent study habits",
    ],
  },
] as const;

export const platformFeatures = [
  {
    title: "History that stays useful",
    description:
      "Sage chats and utility sessions are designed to stay reopenable instead of disappearing after one use.",
    icon: History,
  },
  {
    title: "Saved sessions that support revision",
    description:
      "Students can keep the Sage conversations that matter, revisit them later, and build stronger study continuity across the semester.",
    icon: Save,
  },
  {
    title: "Progress and activity tracking",
    description:
      "The product direction includes clearer tracking for Sage usage, resource activity, study activity, and academic momentum.",
    icon: LineChart,
  },
] as const;

export const workflow = [
  {
    step: "01",
    title: "Bring in your study material",
    description:
      "Start with notes, documents, posts, bookmarks, course resources, or the classes you are managing this semester.",
  },
  {
    step: "02",
    title: "Use Sage for AI study",
    description:
      "Ask Sage questions, use it with paid study contexts, calculate GPA, or plan your week without confusing users with extra AI tools.",
  },
  {
    step: "03",
    title: "Save what matters",
    description:
      "Keep useful Sage chats and utility sessions, reopen history, and avoid starting from scratch every time you study.",
  },
  {
    step: "04",
    title: "Track your momentum",
    description:
      "Use saved Sage sessions, resource usage, and study activity to see where you are improving and where you need another pass.",
  },
] as const;
