import { StudentLinkGrid, StudentPageShell } from "../_components/student-shell";

const toolLinks = [
  {
    href: "/tools/gpa-calculator",
    label: "GPA Calculator",
    hint: "Calculate semester and cumulative GPA values.",
  },
  {
    href: "/tools/ai-note-summarizer",
    label: "AI Note Summarizer",
    hint: "Summarize lecture notes into concise study material.",
  },
  {
    href: "/tools/pdf-chat",
    label: "PDF Chat",
    hint: "Ask questions about uploaded PDF course materials.",
  },
  {
    href: "/tools/flashcard-generator",
    label: "Flashcard Generator",
    hint: "Convert notes or topics into revision cards.",
  },
  {
    href: "/tools/quiz-generator",
    label: "Quiz Generator",
    hint: "Generate practice quizzes from course content.",
  },
  {
    href: "/tools/timetable-planner",
    label: "Timetable Planner",
    hint: "Organize study sessions and weekly schedules.",
  },
];

export default function ToolsPage() {
  return (
    <StudentPageShell
      title="Student tools"
      description="The tools hub groups academic productivity features under a single route."
    >
      <StudentLinkGrid items={toolLinks} />
    </StudentPageShell>
  );
}
