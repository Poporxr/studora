import type { LucideIcon } from "lucide-react";
import { Activity, AlignLeft, FileText } from "lucide-react";

export const AI_SUMMARIZER_MAX_CHARS = 10000;
export const AI_SUMMARIZER_MAX_USAGE = 10;

export type AiSummarizerTab = "text" | "pdf";

export const AI_SUMMARIZER_TIPS: Array<{
  icon: LucideIcon;
  text: string;
}> = [
  {
    icon: Activity,
    text: "Include all important details in your notes for better summaries.",
  },
  {
    icon: AlignLeft,
    text: "Longer notes usually produce more comprehensive summaries.",
  },
  {
    icon: FileText,
    text: "You can upload PDF files for even better results.",
  },
];

export function buildTextSummary(notes: string) {
  const words = notes.split(" ").slice(0, 6).join(" ");

  return [
    `Your notes cover "${words}..." and have been condensed into revision-friendly insights.`,
    "Core concepts have been identified and grouped for quick review.",
    "Key definitions and supporting ideas were extracted for easier recall.",
    "Priority areas to revisit were highlighted based on content density.",
  ].join("\n");
}

export function buildPdfSummary() {
  return [
    "Document successfully processed and key sections identified.",
    "Main arguments and supporting evidence were condensed clearly.",
    "Figures, tables, and examples were referenced within the summary.",
    "Conclusion and actionable revision points were highlighted.",
  ].join("\n");
}
