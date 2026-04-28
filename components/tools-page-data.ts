import {
  BookOpenText,
  CalendarDays,
  Calculator,
  ClipboardCheck,
  ClipboardPen,
  History,
  LineChart,
  MessageSquareText,
  Save,
  Sparkles,
} from "lucide-react";

export const tools = [
  {
    id: "past-questions-solver",
    name: "Past Questions Solver",
    eyebrow: "Exam Prep",
    icon: ClipboardCheck,
    tone: "bg-blue-50 text-blue-700 ring-1 ring-blue-100",
    description:
      "Work through past questions with clearer answers, explanations, and exam-ready structure from text, PDFs, or images.",
    howToUse:
      "Paste a question or upload a past-question file, choose the answer style you need, then review the solved output for revision.",
    features: [
      "Text, PDF, and image-style input flow",
      "Objective and theory answer support",
      "Structured explanations for faster exam revision",
    ],
  },
  {
    id: "assignment-analyzer",
    name: "Assignment Analyzer",
    eyebrow: "Writing",
    icon: ClipboardPen,
    tone: "bg-violet-50 text-violet-700 ring-1 ring-violet-100",
    description:
      "Break down assignment prompts into clearer requirements, structure, arguments, and next writing steps.",
    howToUse:
      "Paste the assignment brief, choose the tone and point of view, then use the generated outline to plan a stronger draft.",
    features: [
      "Prompt breakdown and task clarification",
      "Essay or report structure planning",
      "Opening, body, conclusion, and research direction support",
    ],
  },
  {
    id: "ai-note-summarizer",
    name: "AI Note Summarizer",
    eyebrow: "AI Study",
    icon: Sparkles,
    tone: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100",
    description:
      "Turn class notes, pasted text, or PDFs into cleaner revision points without losing the important ideas.",
    howToUse:
      "Paste your lecture notes or upload a document, generate a summary, then revisit your summary history when you need a faster revision pass.",
    features: [
      "Text and PDF input modes",
      "Summary history for reopening past outputs",
      "Saved summaries for structured revision reuse",
    ],
  },
  {
    id: "quiz-generator",
    name: "Quiz Generator",
    eyebrow: "AI Study",
    icon: ClipboardCheck,
    tone: "bg-violet-50 text-violet-700 ring-1 ring-violet-100",
    description:
      "Generate practice questions from notes or PDFs, then keep the best sessions for later review.",
    howToUse:
      "Choose the source material, generate questions, save useful sessions, and return to weak areas by reviewing missed questions later.",
    features: [
      "Configurable practice quiz generation",
      "Saved sessions with revisit flow",
      "Better tracking of repeated quiz practice over time",
    ],
  },
  {
    id: "flashcard-generator",
    name: "Flashcard Generator",
    eyebrow: "Study",
    icon: BookOpenText,
    tone: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
    description:
      "Convert raw notes into quick recall cards so revision becomes active instead of just rereading.",
    howToUse:
      "Drop in focused notes, generate cards, then cycle through the output for short review sessions between classes or before tests.",
    features: [
      "Fast note-to-card conversion",
      "Study-ready card structure for memory practice",
      "Natural fit with summaries and quiz prep",
    ],
  },
  {
    id: "pdf-chat",
    name: "PDF Chat",
    eyebrow: "AI Study",
    icon: MessageSquareText,
    tone: "bg-sky-50 text-sky-700 ring-1 ring-sky-100",
    description:
      "Ask focused questions about course handouts, lecture slides, and reading materials instead of scanning page by page.",
    howToUse:
      "Upload a document, ask specific questions, save the useful chats, and return to saved sessions when you need context again.",
    features: [
      "Question-driven document exploration",
      "Saved chat sessions with reopenable details",
      "Cleaner follow-up study from long PDFs",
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
      "Summaries, quiz sessions, and other generated work are designed to stay reopenable instead of disappearing after one use.",
    icon: History,
  },
  {
    title: "Saved sessions that support revision",
    description:
      "Students can keep the outputs that matter, revisit them later, and build stronger study continuity across the semester.",
    icon: Save,
  },
  {
    title: "Progress and activity tracking",
    description:
      "The product direction includes clearer tracking for quiz performance, resource usage, study activity, and academic momentum.",
    icon: LineChart,
  },
] as const;

export const workflow = [
  {
    step: "01",
    title: "Bring in your study material",
    description:
      "Start with past questions, assignment briefs, notes, PDFs, course resources, or the classes you are managing this semester.",
  },
  {
    step: "02",
    title: "Use the right tool for the task",
    description:
      "Solve exam questions, analyze assignments, summarize notes, quiz yourself, generate flashcards, question a document, calculate GPA, or plan your week.",
  },
  {
    step: "03",
    title: "Save what matters",
    description:
      "Keep the useful sessions, reopen history, and avoid starting from scratch every time you study.",
  },
  {
    step: "04",
    title: "Track your momentum",
    description:
      "Use saved sessions, quiz performance, and study activity to see where you are improving and where you need another pass.",
  },
] as const;
