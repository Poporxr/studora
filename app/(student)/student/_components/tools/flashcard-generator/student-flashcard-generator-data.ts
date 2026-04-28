import { SAMPLE_BACKS, SAMPLE_FRONTS } from "./student-flashcard-generator-constants";
import type { CardStyle, Flashcard } from "./student-flashcard-generator-types";

export function buildCardsFromText(notes: string, count: number, style: CardStyle): Flashcard[] {
  const cleaned = notes.replace(/\s+/g, " ").trim();
  const chunks = cleaned
    .split(/[.!?]\s+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  return Array.from({ length: count }, (_, index) => {
    const chunk = chunks[index % Math.max(chunks.length, 1)] ?? "";
    const compactChunk = chunk || "your study material";
    const frontSeed = SAMPLE_FRONTS[index % SAMPLE_FRONTS.length];
    const backSeed = SAMPLE_BACKS[index % SAMPLE_BACKS.length];

    if (style === "Definition / Term") {
      return {
        id: `text-${index}`,
        front: `Key Term ${index + 1}: ${compactChunk.slice(0, 42)}`,
        back: `${compactChunk}. ${backSeed}`,
      };
    }

    if (style === "Prompt / Recall") {
      return {
        id: `text-${index}`,
        front: `Recall Prompt ${index + 1}: Explain ${compactChunk.slice(0, 52)}.`,
        back: `${backSeed} Use this note detail in your answer: ${compactChunk}.`,
      };
    }

    return {
      id: `text-${index}`,
      front: `${frontSeed} ${compactChunk.slice(0, 56)}${compactChunk.length > 56 ? "..." : ""}`,
      back: `${compactChunk}. ${backSeed}`,
    };
  });
}
