import type { LucideIcon } from "lucide-react";
import { Activity, AlignLeft, FileText } from "lucide-react";

export const AI_SUMMARIZER_MAX_CHARS = 10000;
export const AI_SUMMARIZER_MAX_USAGE = 10;
export const AI_SUMMARIZER_MIN_TEXT_CHARS = 40;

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

