export const SAGE_RESPONSE_MODES = ["standard", "study", "research"] as const;

export type SageResponseMode = (typeof SAGE_RESPONSE_MODES)[number];

export function getModeSystemInstruction(mode: SageResponseMode) {
  if (mode === "study") {
    return [
      "The user selected Study Mode.",
      "Return a structured learning response using these exact markdown section headings when they fit: ## Explanation, ## Key points, ## Worked example, ## Common mistakes, ## Next steps.",
      "Keep the response on the normal Sage page as clean markdown, not a card layout.",
      "Use short paragraphs, white-friendly bullet lists, and concrete examples.",
      "If a worked example does not fit the user's request, omit that section instead of forcing it.",
      "End with one short next-step question or offer.",
    ].join(" ");
  }

  if (mode === "research") {
    return [
      "The user selected Research Mode.",
      "Use current web research when useful, then return a structured research response using these exact markdown section headings: ## Short answer, ## Findings, ## Sources, ## Confidence.",
      "Keep the response concise and readable on a mobile screen.",
      "The Sources section must be compact: each source should be a markdown bullet with source title and domain or URL.",
      "Mention freshness when information may change.",
      "Do not invent sources. If you cannot verify a claim, say so.",
    ].join(" ");
  }

  return "";
}

export function buildModeUserInstruction({
  isGeneral,
  message,
  mode,
  wantsTable,
}: {
  isGeneral: boolean;
  message: string;
  mode: SageResponseMode;
  wantsTable: boolean;
}) {
  if (mode === "study") {
    return [
      message,
      "",
      "Answer in Study Mode.",
      isGeneral
        ? "Teach this as a standalone study explanation."
        : "Use the loaded material as the primary source for academic claims.",
      "Use concise markdown with the Study Mode sections where helpful.",
      wantsTable ? "Use a markdown table only if it improves the comparison." : "Do not use a table unless it is explicitly necessary.",
    ].join("\n");
  }

  if (mode === "research") {
    return [
      message,
      "",
      "Answer in Research Mode.",
      isGeneral
        ? "Use web research for current or externally verifiable facts."
        : "Compare the loaded material with web research only when useful; clearly separate document-based points from web-based points.",
      "Use the Research Mode sections and include compact source bullets.",
    ].join("\n");
  }

  return !isGeneral && wantsTable
    ? `${message}\n\nIf the source chunks support this, answer with a markdown table with clear columns.`
    : `${message}\n\nAnswer in concise paragraphs and bullets. Do not use a table unless it is explicitly necessary.`;
}

export function buildModeFallbackAnswer(mode: SageResponseMode, fallbackText: string) {
  if (mode === "study") {
    return [
      "## Explanation",
      "",
      fallbackText,
      "",
      "## Next steps",
      "",
      "- Ask me to turn this into a quiz, flashcards, or a simpler explanation.",
    ].join("\n");
  }

  if (mode === "research") {
    return [
      "## Short answer",
      "",
      fallbackText,
      "",
      "## Sources",
      "",
      "- I could not load verified web sources for this answer.",
      "",
      "## Confidence",
      "",
      "Low until sources are available.",
    ].join("\n");
  }

  return fallbackText;
}
