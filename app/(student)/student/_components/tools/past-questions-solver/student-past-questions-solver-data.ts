import type { LucideIcon } from "lucide-react";
import { BookOpenCheck, ClipboardCheck, FileText } from "lucide-react";

export const PAST_QUESTIONS_SOLVER_MAX_CHARS = 12000;
export const PAST_QUESTIONS_SOLVER_MAX_USAGE = 10;
export const PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS = 80;

export type PastQuestionsSolverTab = "question" | "upload";
export type PastQuestionsFilter = "all" | "objective" | "theory";
export type PastQuestionType = "objective" | "theory";

export type DetectedPastQuestion = {
  id: string;
  number: number;
  type: PastQuestionType;
  question: string;
  marks?: number;
  options?: Array<{
    key: string;
    text: string;
  }>;
  correctAnswer?: string;
  answer: string;
  keyPoints: string[];
};

export const PAST_QUESTIONS_SOLVER_TIPS: Array<{
  icon: LucideIcon;
  text: string;
}> = [
  {
    icon: ClipboardCheck,
    text: "Add the course code, exam year, and instruction line so answers match the question context.",
  },
  {
    icon: BookOpenCheck,
    text: "Paste marking scheme notes when you have them to get exam-focused solution steps.",
  },
  {
    icon: FileText,
    text: "Upload a PDF or image scan when your past question has diagrams, tables, or multiple sections.",
  },
];

const sampleQuestions: DetectedPastQuestion[] = [
  {
    id: "obj-1",
    number: 1,
    type: "objective",
    question: "What is the primary function of an operating system?",
    marks: 1,
    options: [
      { key: "A", text: "To create documents" },
      { key: "B", text: "To manage computer hardware and software resources" },
      { key: "C", text: "To browse the internet" },
      { key: "D", text: "To design websites" },
    ],
    correctAnswer: "B",
    answer:
      "An operating system manages computer hardware and software resources and provides common services for computer programs.",
    keyPoints: [
      "OS acts as an interface between user and hardware.",
      "It manages CPU, memory, storage, and I/O devices.",
      "Examples include Windows, Linux, macOS, and Android.",
    ],
  },
  {
    id: "obj-2",
    number: 2,
    type: "objective",
    question: "Which of the following is an example of application software?",
    marks: 1,
    options: [
      { key: "A", text: "Windows" },
      { key: "B", text: "Linux kernel" },
      { key: "C", text: "Microsoft Word" },
      { key: "D", text: "Device driver" },
    ],
    correctAnswer: "C",
    answer:
      "Microsoft Word is application software because it helps users perform a specific task.",
    keyPoints: [
      "Application software is built for end-user tasks.",
      "System software manages the computer itself.",
      "Word processors, spreadsheets, and media players are application software.",
    ],
  },
  {
    id: "thy-31",
    number: 31,
    type: "theory",
    question:
      "Explain the difference between operating system and application software.",
    marks: 5,
    answer:
      "An operating system is system software that acts as an interface between the user and computer hardware. It manages resources such as CPU, memory, storage, and I/O devices. Application software is designed to perform specific tasks for end users, such as writing documents, browsing, calculating, or playing media.",
    keyPoints: [
      "Operating system manages hardware and system resources.",
      "Application software performs user-facing tasks.",
      "Applications usually run on top of an operating system.",
      "Examples of OS include Windows and Linux; examples of applications include Word and Excel.",
    ],
  },
  {
    id: "thy-32",
    number: 32,
    type: "theory",
    question: "What is recursion? Give an example.",
    marks: 4,
    answer:
      "Recursion is a programming technique where a function calls itself to solve a smaller version of the same problem. A common example is factorial, where factorial(n) is calculated as n multiplied by factorial(n - 1), with factorial(1) stopping the recursion.",
    keyPoints: [
      "A recursive function calls itself.",
      "It must have a base case to stop.",
      "It is useful for repeated or nested problems.",
    ],
  },
  {
    id: "obj-3",
    number: 3,
    type: "objective",
    question: "Which of these is NOT a programming language?",
    marks: 1,
    options: [
      { key: "A", text: "Python" },
      { key: "B", text: "Java" },
      { key: "C", text: "Microsoft Excel" },
      { key: "D", text: "C++" },
    ],
    correctAnswer: "C",
    answer:
      "Microsoft Excel is spreadsheet application software, not a programming language.",
    keyPoints: [
      "Python, Java, and C++ are programming languages.",
      "Excel is used for spreadsheets and data analysis.",
      "Some tools support scripting but are not themselves programming languages.",
    ],
  },
];

export function scanQuestionsFromText(text: string): DetectedPastQuestion[] {
  const normalized = text.trim();

  if (!normalized || !/[?]/.test(normalized)) {
    return [];
  }

  return sampleQuestions.map((question) => ({ ...question }));
}

export function scanQuestionsFromFile(fileName: string): DetectedPastQuestion[] {
  if (!fileName.trim()) {
    return [];
  }

  return sampleQuestions.map((question) => ({ ...question }));
}
