import type { PreviewQuestion, QuestionType, QuizSettings } from "./student-quiz-generator-types";

export const QUIZ_MAX_USAGE = 10;
export const QUIZ_MAX_CHARS = 50000;
export const QUIZ_MIN_TEXT_CHARS = 80;
export const QUIZ_TIME_OPTIONS = [
  "No Limit",
  "10 min",
  "20 min",
  "30 min",
  "45 min",
  "Custom",
] as const;

export type TimeOption = (typeof QUIZ_TIME_OPTIONS)[number];

const QUESTION_BANK: Record<QuestionType, PreviewQuestion[]> = {
  "Multiple Choice": [
    {
      id: "mc-1",
      question: "What is the time complexity of Binary Search?",
      options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
      answerIndex: 1,
      explanation:
        "Binary search eliminates half of the remaining elements in each step, so its time complexity is O(log n).",
    },
    {
      id: "mc-2",
      question: "Which data structure follows the LIFO principle?",
      options: ["Queue", "Stack", "Linked List", "Heap"],
      answerIndex: 1,
      explanation:
        "A stack uses the Last In, First Out rule, meaning the most recently added item is removed first.",
    },
    {
      id: "mc-3",
      question: "What is the main purpose of a database index?",
      options: [
        "To store backup copies",
        "To speed up lookups",
        "To reduce table columns",
        "To encrypt records",
      ],
      answerIndex: 1,
      explanation:
        "Indexes improve retrieval speed by helping the database find matching rows without scanning every record.",
    },
    {
      id: "mc-4",
      question: "Which notation describes worst-case performance?",
      options: ["Theta", "Omega", "Big O", "Sigma"],
      answerIndex: 2,
      explanation:
        "Big O notation is commonly used to describe the upper bound or worst-case growth rate of an algorithm.",
    },
    {
      id: "mc-5",
      question: "Which SQL clause is used to filter grouped results?",
      options: ["WHERE", "HAVING", "ORDER BY", "JOIN"],
      answerIndex: 1,
      explanation:
        "HAVING filters results after grouping has already happened, unlike WHERE which filters rows before grouping.",
    },
  ],
  "True / False": [
    {
      id: "tf-1",
      question: "Binary Search works by repeatedly dividing the search interval in half.",
      options: ["True", "False"],
      answerIndex: 0,
      explanation:
        "Binary search eliminates half of the remaining elements at each step, which is why it is efficient on sorted data.",
    },
    {
      id: "tf-2",
      question: "A queue removes the newest item first.",
      options: ["True", "False"],
      answerIndex: 1,
      explanation:
        "A queue follows FIFO, so the oldest inserted item is removed first, not the newest one.",
    },
    {
      id: "tf-3",
      question: "Normalization helps reduce redundancy in databases.",
      options: ["True", "False"],
      answerIndex: 0,
      explanation:
        "Normalization organizes data to reduce duplication and improve consistency across related tables.",
    },
  ],
  Mixed: [
    {
      id: "mix-1",
      question: "Which condition must be true before Binary Search can be applied correctly?",
      options: [
        "The list must contain only numbers",
        "The data must be sorted",
        "The array size must be even",
        "The search key must be unique",
      ],
      answerIndex: 1,
      explanation:
        "Binary search depends on sorted ordering so it can discard half the search space after each comparison.",
    },
    {
      id: "mix-2",
      question: "A stack is commonly used in undo operations.",
      options: ["True", "False"],
      answerIndex: 0,
      explanation:
        "Undo systems usually need the latest action first, which matches the LIFO behavior of a stack.",
    },
    {
      id: "mix-3",
      question: "Which command adds a new row to a SQL table?",
      options: ["UPDATE", "INSERT", "ALTER", "MERGE"],
      answerIndex: 1,
      explanation:
        "INSERT is the SQL command used to create a new record in a table.",
    },
    {
      id: "mix-4",
      question: "The best-case time complexity of linear search is O(1).",
      options: ["True", "False"],
      answerIndex: 0,
      explanation:
        "If the target is found in the first position, linear search completes immediately, which is constant time.",
    },
  ],
};

export function buildPreviewQuestions(settings: QuizSettings): PreviewQuestion[] {
  const source =
    settings.questionType === "Mixed"
      ? QUESTION_BANK.Mixed
      : QUESTION_BANK[settings.questionType];

  return Array.from({ length: settings.count }, (_, index) => {
    const base = source[index % source.length];
    return {
      ...base,
      id: `${base.id}-${index}`,
    };
  });
}

export function formatTimeLeft(timeLimit: TimeOption) {
  if (timeLimit === "No Limit") return "No limit";
  if (timeLimit === "Custom") return "30:00";

  const minutes = Number(timeLimit.replace(/\D/g, ""));
  return `${String(minutes).padStart(2, "0")}:00`;
}
