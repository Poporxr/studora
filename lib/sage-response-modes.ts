export const SAGE_RESPONSE_MODES = ["standard", "study", "research"] as const;

export type SageResponseMode = (typeof SAGE_RESPONSE_MODES)[number];

export const SAGE_MARKDOWN_FORMAT_INSTRUCTION = [
  "Return clean GitHub-flavored Markdown.",
  "Use fenced code blocks only for real executable/config code, and always include a language tag such as ```ts, ```js, ```python, ```sql, or ```json.",
  "Do not wrap algebra steps, normal explanations, copied document text, or patch-style reasoning in code fences.",
  "Use display math only for real formulas with $$...$$ or \\[...\\].",
  "Use inline math only with \\(...\\); do not use single-dollar inline math.",
  "For worked equation solving, prefer numbered markdown steps and plain text unless a line genuinely needs LaTeX.",
].join(" ");

export function getModeSystemInstruction(mode: SageResponseMode) {
  if (mode === "study") {
    return [
      "The user selected Study Mode.",
      "Return a structured learning response using these exact markdown section headings when they fit: ## Explanation, ## Key points, ## Worked example, ## Common mistakes, ## Next steps.",
      "Keep the response on the normal Sage page as clean markdown, not a card layout.",
      "Teach thoroughly: explain why and how, define unfamiliar terms, and walk through a concrete example step by step. Use readable paragraphs and bullets, but do not compress the lesson into a few brief points.",
      "If a worked example does not fit the user's request, omit that section instead of forcing it.",
      "End with one short next-step question or offer.",
    ].join(" ");
  }

  if (mode === "research") {
    return [
      "The user selected Research Mode.",
      "Use current web research when useful, then return a structured research response using these exact markdown section headings: ## Short answer, ## Findings, ## Confidence.",
      "Under ## Short answer, write one or two normal paragraphs, not a table or list. Start the first sentence with a bold lead-in such as **Bottom line:**, **What matters:**, or **Quick take:**.",
      "Keep the response concise and readable on a mobile screen.",
      "Do not create a Sources or References section yourself; the app will render verified references separately.",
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
      "Develop the explanation with enough detail to understand the topic, a worked example where relevant, and practical mistakes to avoid. Use the Study Mode sections where helpful.",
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
        : "Research uses public internet sources, not the attached document. Do not use or claim access to the loaded PDF/resource in this answer.",
      "Use the Research Mode sections. Do not add a Sources or References section yourself.",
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
      "## References",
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
