type SageModelRoute = {
  maxCompletionTokens: number;
  model: string;
};

function wantsLongAnswer(message: string) {
  const normalized = message.toLowerCase();

  return (
    normalized.includes("summarize") ||
    normalized.includes("summary") ||
    normalized.includes("explain in detail") ||
    normalized.includes("full breakdown") ||
    normalized.includes("detailed") ||
    normalized.includes("study guide")
  );
}

export function getSageModelRoute({
  isDocument,
  message,
  mode,
}: {
  isDocument: boolean;
  message: string;
  mode: "standard" | "study" | "research";
}): SageModelRoute {
  if (mode === "research") {
    return {
      maxCompletionTokens: 1500,
      model: process.env.SAGE_RESEARCH_GROQ_MODEL && !process.env.SAGE_RESEARCH_GROQ_MODEL.startsWith("groq/compound") ? process.env.SAGE_RESEARCH_GROQ_MODEL : "openai/gpt-oss-20b",
    };
  }

  if (mode === "study" || wantsLongAnswer(message)) {
    return {
      maxCompletionTokens: mode === "study" ? 3200 : 1600,
      model: process.env.SAGE_DEEP_GROQ_MODEL || process.env.SAGE_GROQ_MODEL || "openai/gpt-oss-20b",
    };
  }

  return {
    maxCompletionTokens: isDocument ? 1100 : 1200,
    model: process.env.SAGE_FAST_GROQ_MODEL || process.env.SAGE_GROQ_MODEL || "openai/gpt-oss-20b",
  };
}

export function logSageTiming({
  durationMs,
  metadata,
  phase,
}: {
  durationMs: number;
  metadata?: Record<string, unknown>;
  phase: string;
}) {
  if (process.env.SAGE_DEBUG_TIMING !== "1") return;
  console.info("[sage-timing]", {
    durationMs: Math.round(durationMs),
    phase,
    ...metadata,
  });
}
