import type { Flashcard } from "./student-flashcard-generator-types";

export const MAX_USAGE = 20;
export const MAX_CHARS = 50000;
export const MIN_TEXT_CHARS = 80;

export const SAMPLE_FRONTS = [
  "What is the core concept introduced in this material?",
  "Which definition should you remember for revision?",
  "What practical example best explains this topic?",
  "What is the most important exam-ready takeaway here?",
  "How would you explain this concept in one sentence?",
  "What process or sequence is described in this note?",
];

export const SAMPLE_BACKS = [
  "It focuses on the main idea, why it matters, and how it is applied in context.",
  "The key definition is the exact meaning of the topic and its use in study or practice.",
  "A practical example connects the concept to a familiar real-world or classroom scenario.",
  "The strongest takeaway is usually the rule, formula, structure, or principle likely to be tested.",
  "A strong one-sentence explanation should be short, clear, and specific enough for revision.",
  "The sequence highlights the main steps, order, or flow you should remember during recall.",
];

export const PDF_SAMPLE_CARDS: Flashcard[] = [
  {
    id: "pdf-1",
    front: "What is a stack in data structures?",
    back: "A stack is a linear data structure that follows the LIFO principle. Items are added and removed from the top.",
  },
  {
    id: "pdf-2",
    front: "What operation adds an item to a stack?",
    back: "The push operation adds a new item to the top of the stack.",
  },
  {
    id: "pdf-3",
    front: "What operation removes an item from a stack?",
    back: "The pop operation removes the top item from the stack.",
  },
  {
    id: "pdf-4",
    front: "Why are stacks useful?",
    back: "Stacks are useful for undo systems, function calls, expression evaluation, and depth-first search.",
  },
];
