export type StudentPdfChatMessage = {
  role: "student" | "ai";
  text: string;
};

export type StudentPdfChatSavedItem = {
  id: string;
  title: string;
  pdfName: string;
  pdfSize: string;
  course: string;
  createdAt: string;
  questionCount: number;
  status: "Saved" | "Pinned";
  summary: string;
  messages: StudentPdfChatMessage[];
  suggestedActions: string[];
};

export const STUDENT_PDF_CHAT_SAVED_PAGE_SIZE = 4;

export const studentPdfChatSavedChats: StudentPdfChatSavedItem[] = [
  {
    id: "pdf-chat-1",
    title: "Linked list revision chat",
    pdfName: "Data Structures Complete Notes.pdf",
    pdfSize: "12.5 MB",
    course: "CMP 201",
    createdAt: "Today, 10:12 AM",
    questionCount: 6,
    status: "Saved",
    summary:
      "Focused on linked lists, stacks, queues, and implementation mistakes from the uploaded data structures notes.",
    messages: [
      {
        role: "student",
        text: "What is a linked list and when should I use it?",
      },
      {
        role: "ai",
        text: "A linked list stores data in nodes connected by references. Use it when frequent insertion and deletion are more important than direct index access.",
      },
      {
        role: "student",
        text: "What mistakes should I avoid in exams?",
      },
      {
        role: "ai",
        text: "Watch for null pointer cases, forgetting to update the head node, and losing the next reference while inserting or deleting nodes.",
      },
    ],
    suggestedActions: [
      "Create flashcards for linked-list edge cases.",
      "Practice two insertion and deletion diagrams.",
      "Review stack versus queue access rules.",
    ],
  },
  {
    id: "pdf-chat-2",
    title: "Normalization questions",
    pdfName: "Database Schema Design Notes.pdf",
    pdfSize: "9.1 MB",
    course: "CSC 203",
    createdAt: "Yesterday, 6:45 PM",
    questionCount: 4,
    status: "Pinned",
    summary:
      "Covered 1NF, 2NF, 3NF, functional dependency, and how to spot partial dependency in schema examples.",
    messages: [
      {
        role: "student",
        text: "Explain 2NF in simple terms.",
      },
      {
        role: "ai",
        text: "2NF means the table is already in 1NF and every non-key attribute depends on the whole primary key, not only part of it.",
      },
      {
        role: "student",
        text: "How do I identify partial dependency?",
      },
      {
        role: "ai",
        text: "Look for a non-key column that depends on only one part of a composite key. That is usually a sign the table should be split.",
      },
    ],
    suggestedActions: [
      "Make a 1NF, 2NF, 3NF comparison note.",
      "Solve one normalization table example.",
      "Save functional dependency definitions.",
    ],
  },
  {
    id: "pdf-chat-3",
    title: "Essay structure help",
    pdfName: "Essay Writing Fundamentals.pdf",
    pdfSize: "6.2 MB",
    course: "GST 101",
    createdAt: "Apr 20, 2:30 PM",
    questionCount: 3,
    status: "Saved",
    summary:
      "Summarized essay planning, thesis clarity, paragraph flow, and timed writing structure from the GST handout.",
    messages: [
      {
        role: "student",
        text: "How should I structure an essay introduction?",
      },
      {
        role: "ai",
        text: "Start with context, narrow the topic, then end with a clear thesis that states your main argument.",
      },
      {
        role: "student",
        text: "How do I avoid weak paragraphs?",
      },
      {
        role: "ai",
        text: "Keep each paragraph focused on one idea, support it with explanation or evidence, and connect it back to the thesis.",
      },
    ],
    suggestedActions: [
      "Practice a five-minute essay outline.",
      "Write three stronger topic sentences.",
      "Review transition phrases before exams.",
    ],
  },
  {
    id: "pdf-chat-4",
    title: "Set theory PDF chat",
    pdfName: "Logic, Sets and Relations Notes.pdf",
    pdfSize: "7.8 MB",
    course: "MAT 201",
    createdAt: "Apr 18, 9:05 PM",
    questionCount: 5,
    status: "Pinned",
    summary:
      "Explained union, intersection, subsets, relation properties, and proof patterns from discrete mathematics notes.",
    messages: [
      {
        role: "student",
        text: "What is the difference between union and intersection?",
      },
      {
        role: "ai",
        text: "Union combines all members from both sets, while intersection keeps only the members common to both sets.",
      },
      {
        role: "student",
        text: "How do I test if a relation is transitive?",
      },
      {
        role: "ai",
        text: "Check whether whenever a is related to b and b is related to c, a is also related to c.",
      },
    ],
    suggestedActions: [
      "Draw Venn diagrams for set operations.",
      "Memorize relation property definitions.",
      "Practice two proof examples.",
    ],
  },
];

export function getStudentPdfChatSavedItem(id: string) {
  return studentPdfChatSavedChats.find((item) => item.id === id) ?? null;
}
