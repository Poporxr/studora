export type StudentAiSummaryHistoryItem = {
  id: string;
  title: string;
  sourceType: "Text" | "PDF";
  sourceName: string;
  inputPreview: string;
  sourceContent: string;
  summaryPreview: string;
  summaryPoints: string[];
  suggestedActions: string[];
  createdAt: string;
  wordCount: string;
  status: "Saved" | "Generated";
};

export const STUDENT_AI_SUMMARIZER_HISTORY_PAGE_SIZE = 4;

export const studentAiSummarizerHistory: StudentAiSummaryHistoryItem[] = [
  {
    id: "summary-1",
    title: "Data Structures revision notes",
    sourceType: "Text",
    sourceName: "Pasted lecture notes",
    inputPreview: "Stacks, queues, linked lists, arrays, and time complexity...",
    sourceContent:
      "Stacks, queues, linked lists, arrays, and time complexity. Arrays provide indexed access, linked lists support flexible insertion, stacks follow last-in-first-out, and queues follow first-in-first-out. Compare each structure by insertion, deletion, traversal, and memory behavior.",
    summaryPreview:
      "Core linear data structures were condensed into revision points with priority areas for traversal and insertion operations.",
    summaryPoints: [
      "Arrays, linked lists, stacks, and queues were grouped by access pattern and common operations.",
      "Time complexity was highlighted as the main comparison point across insertion, deletion, and traversal.",
      "Stacks and queues were separated by their access rules: LIFO for stacks and FIFO for queues.",
      "Linked list revision should focus on pointer updates, edge cases, and empty-list handling.",
    ],
    suggestedActions: [
      "Review stack and queue implementation examples.",
      "Practice Big-O comparison questions.",
      "Turn pointer edge cases into flashcards.",
    ],
    createdAt: "Today, 9:20 AM",
    wordCount: "428 words",
    status: "Saved",
  },
  {
    id: "summary-2",
    title: "CMP 201 lecture handout.pdf",
    sourceType: "PDF",
    sourceName: "CMP 201 lecture handout.pdf",
    inputPreview: "Lecture handout covering recursion and binary search trees.",
    sourceContent:
      "PDF source: CMP 201 lecture handout.pdf. The file covers recursion, binary search trees, traversal methods, and common exam patterns.",
    summaryPreview:
      "The summary highlights recursive thinking, base cases, tree traversal patterns, and exam-focused comparison points.",
    summaryPoints: [
      "Recursive functions need a clear base case before the repeated step.",
      "Binary search trees depend on ordered insertion, with smaller values left and larger values right.",
      "Traversal methods should be revised separately: inorder, preorder, and postorder.",
      "Most exam mistakes come from skipping null checks or mixing traversal order.",
    ],
    suggestedActions: [
      "Sketch a tree and trace each traversal order.",
      "Attempt two recursion past questions.",
      "Summarize base-case rules into a short note.",
    ],
    createdAt: "Yesterday, 7:42 PM",
    wordCount: "612 words",
    status: "Generated",
  },
  {
    id: "summary-3",
    title: "Database normalization notes",
    sourceType: "Text",
    sourceName: "Pasted database notes",
    inputPreview: "1NF, 2NF, 3NF, partial dependency, transitive dependency...",
    sourceContent:
      "1NF, 2NF, 3NF, partial dependency, transitive dependency, and functional dependency examples. Focus on how each normal form removes a specific database design problem.",
    summaryPreview:
      "Normalization stages were grouped into a compact checklist with common mistakes and dependency examples.",
    summaryPoints: [
      "First normal form removes repeating groups and keeps values atomic.",
      "Second normal form removes partial dependency from composite keys.",
      "Third normal form removes transitive dependency between non-key attributes.",
      "Functional dependency examples are the fastest way to detect normalization issues.",
    ],
    suggestedActions: [
      "Create a 1NF to 3NF comparison table.",
      "Practice spotting partial dependencies.",
      "Review one normalization worked example.",
    ],
    createdAt: "Apr 20, 3:18 PM",
    wordCount: "355 words",
    status: "Saved",
  },
  {
    id: "summary-4",
    title: "Discrete mathematics set theory",
    sourceType: "Text",
    sourceName: "Pasted set theory notes",
    inputPreview: "Union, intersection, subsets, proofs, relations, and functions...",
    sourceContent:
      "Union, intersection, subsets, proofs, relations, and functions. Relation properties include reflexive, symmetric, antisymmetric, and transitive rules. Use definitions before solving proof examples.",
    summaryPreview:
      "Set operations and relation properties were reduced into definitions, formulas, and quick proof reminders.",
    summaryPoints: [
      "Union combines members from both sets, while intersection keeps only shared members.",
      "Subsets should be checked by verifying every member of one set appears in another.",
      "Relations can be tested for reflexive, symmetric, antisymmetric, and transitive properties.",
      "Proof questions become easier when definitions are written before examples.",
    ],
    suggestedActions: [
      "Memorize relation property definitions.",
      "Practice Venn diagram examples.",
      "Convert each set rule into a flashcard.",
    ],
    createdAt: "Apr 19, 5:05 PM",
    wordCount: "289 words",
    status: "Generated",
  },
  {
    id: "summary-5",
    title: "English essay structure.pdf",
    sourceType: "PDF",
    sourceName: "English essay structure.pdf",
    inputPreview: "Essay writing fundamentals and paragraph structure.",
    sourceContent:
      "PDF source: English essay structure.pdf. The file explains essay introductions, paragraph structure, thesis clarity, transitions, and timed writing plans.",
    summaryPreview:
      "The generated notes explain thesis clarity, paragraph flow, transitions, and timed essay planning.",
    summaryPoints: [
      "A strong essay starts with a clear thesis and a focused introduction.",
      "Each paragraph should carry one main idea with evidence or explanation.",
      "Transitions help the reader follow the argument between paragraphs.",
      "Timed essays need a short outline before writing to avoid weak conclusions.",
    ],
    suggestedActions: [
      "Draft a five-minute essay outline.",
      "Practice writing clearer topic sentences.",
      "Review common transition phrases.",
    ],
    createdAt: "Apr 17, 11:26 AM",
    wordCount: "496 words",
    status: "Saved",
  },
];

export function getStudentAiSummaryHistoryItem(id: string) {
  return studentAiSummarizerHistory.find((item) => item.id === id) ?? null;
}
