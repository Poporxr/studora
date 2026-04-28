import type { ResultTab } from "./student-assignment-analyzer-types";

export const MAX_CHARS = 5000;
export const MAX_USAGE = 20;
export const MIN_TEXT_CHARS = 80;

export const resultTabs: Array<{ id: ResultTab; label: string }> = [
  { id: "outline", label: "Outline" },
  { id: "structure", label: "Structure" },
  { id: "keyPoints", label: "Key Points" },
  { id: "references", label: "References" },
];
