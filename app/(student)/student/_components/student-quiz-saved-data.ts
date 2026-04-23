export type StudentSavedQuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  selectedAnswer: string;
  explanation: string;
};

export type StudentSavedQuizSession = {
  id: string;
  title: string;
  course: string;
  sourceType: "Text" | "PDF";
  sourceName: string;
  createdAt: string;
  difficulty: "Easy" | "Medium" | "Hard";
  questionType: "Multiple Choice" | "True / False" | "Mixed";
  attempted: number;
  passed: number;
  failed: number;
  score: number;
  status: "Passed" | "Needs review";
  summary: string;
  questions: StudentSavedQuizQuestion[];
};

export const STUDENT_SAVED_QUIZ_PAGE_SIZE = 4;

export const studentSavedQuizSessions: StudentSavedQuizSession[] = [
  {
    id: "quiz-session-1",
    title: "Data Structures Practice Quiz",
    course: "CMP 201",
    sourceType: "Text",
    sourceName: "Pasted data structures notes",
    createdAt: "Today, 11:05 AM",
    difficulty: "Medium",
    questionType: "Multiple Choice",
    attempted: 10,
    passed: 8,
    failed: 2,
    score: 80,
    status: "Passed",
    summary:
      "Practice session covering binary search, stacks, queues, indexing, and algorithm complexity.",
    questions: [
      {
        id: "q1",
        question: "What is the time complexity of Binary Search?",
        options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
        correctAnswer: "O(log n)",
        selectedAnswer: "O(log n)",
        explanation:
          "Binary search halves the search space each step, giving logarithmic time.",
      },
      {
        id: "q2",
        question: "Which data structure follows the LIFO principle?",
        options: ["Queue", "Stack", "Linked List", "Heap"],
        correctAnswer: "Stack",
        selectedAnswer: "Stack",
        explanation:
          "A stack removes the most recently added item first.",
      },
      {
        id: "q3",
        question: "Which notation describes worst-case performance?",
        options: ["Theta", "Omega", "Big O", "Sigma"],
        correctAnswer: "Big O",
        selectedAnswer: "Theta",
        explanation:
          "Big O is commonly used for the upper bound or worst-case growth rate.",
      },
    ],
  },
  {
    id: "quiz-session-2",
    title: "Database Normalization Check",
    course: "CSC 203",
    sourceType: "PDF",
    sourceName: "Database Schema Design Notes.pdf",
    createdAt: "Yesterday, 8:12 PM",
    difficulty: "Hard",
    questionType: "Mixed",
    attempted: 12,
    passed: 7,
    failed: 5,
    score: 58,
    status: "Needs review",
    summary:
      "Generated from database notes and focused on normal forms, dependency types, and schema cleanup.",
    questions: [
      {
        id: "q1",
        question: "Normalization helps reduce redundancy in databases.",
        options: ["True", "False"],
        correctAnswer: "True",
        selectedAnswer: "True",
        explanation:
          "Normalization organizes tables to reduce duplication and improve consistency.",
      },
      {
        id: "q2",
        question: "Which normal form removes partial dependency?",
        options: ["1NF", "2NF", "3NF", "BCNF"],
        correctAnswer: "2NF",
        selectedAnswer: "3NF",
        explanation:
          "2NF removes partial dependency from tables with composite keys.",
      },
    ],
  },
  {
    id: "quiz-session-3",
    title: "GST Essay Structure Quiz",
    course: "GST 101",
    sourceType: "PDF",
    sourceName: "Essay Writing Fundamentals.pdf",
    createdAt: "Apr 20, 4:18 PM",
    difficulty: "Easy",
    questionType: "True / False",
    attempted: 8,
    passed: 8,
    failed: 0,
    score: 100,
    status: "Passed",
    summary:
      "Quick revision session on essay introductions, thesis clarity, paragraph structure, and transitions.",
    questions: [
      {
        id: "q1",
        question: "A good essay paragraph should focus on one main idea.",
        options: ["True", "False"],
        correctAnswer: "True",
        selectedAnswer: "True",
        explanation:
          "Focused paragraphs are easier to follow and support the thesis better.",
      },
    ],
  },
  {
    id: "quiz-session-4",
    title: "Discrete Math Set Theory",
    course: "MAT 201",
    sourceType: "Text",
    sourceName: "Pasted set theory notes",
    createdAt: "Apr 18, 6:30 PM",
    difficulty: "Medium",
    questionType: "Mixed",
    attempted: 10,
    passed: 6,
    failed: 4,
    score: 60,
    status: "Passed",
    summary:
      "Covers union, intersection, subsets, relation properties, and proof-oriented definitions.",
    questions: [
      {
        id: "q1",
        question: "Union keeps only members common to both sets.",
        options: ["True", "False"],
        correctAnswer: "False",
        selectedAnswer: "False",
        explanation:
          "Intersection keeps common members. Union combines members from both sets.",
      },
    ],
  },
];

export function getStudentSavedQuizSession(id: string) {
  return studentSavedQuizSessions.find((session) => session.id === id) ?? null;
}
