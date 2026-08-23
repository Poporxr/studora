import type { Prisma } from "@/app/generated/prisma/client";

export type ModerationSignal = {
  className: string;
  score: number;
};

export type ModerationPolicyResult = {
  category: string | null;
  maxScore: number;
  points: number;
  reason: string | null;
  shouldReject: boolean;
  severity: "none" | "mild" | "standard" | "severe";
  signals: ModerationSignal[];
};

const SAFE_PREFIXES = ["no_", "not_", "non_", "safe", "general_not"];
const SEVERE_TERMS = ["child", "underage", "minor", "sexual_abuse", "terror", "extremism", "credible_threat"];
const STANDARD_TERMS = ["nsfw", "explicit", "nude", "nudity", "sexual", "sex", "gore", "blood", "violence", "violent", "weapon", "gun", "drug", "hate", "harassment", "spam", "scam", "self_harm", "suicide"];
const MILD_TERMS = ["suggestive", "profanity", "insult", "toxic", "bully"];

function normalizedClass(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "_");
}

function isSafeClass(className: string) {
  return SAFE_PREFIXES.some((prefix) => className.startsWith(prefix) || className.includes(`_${prefix}`));
}

function categoryFor(className: string) {
  if (SEVERE_TERMS.some((term) => className.includes(term))) return "severe_safety";
  if (className.includes("hate")) return "hate";
  if (className.includes("harassment") || className.includes("bully") || className.includes("toxic") || className.includes("insult")) return "harassment";
  if (className.includes("self_harm") || className.includes("suicide")) return "self_harm";
  if (className.includes("spam") || className.includes("scam")) return "spam";
  if (className.includes("drug")) return "drugs";
  if (className.includes("weapon") || className.includes("gun")) return "weapons";
  if (className.includes("violence") || className.includes("violent") || className.includes("gore") || className.includes("blood")) return "violence";
  if (className.includes("nsfw") || className.includes("sexual") || className.includes("nude") || className.includes("nudity") || className.includes("sex") || className.includes("suggestive")) return "sexual_content";
  if (className.includes("profanity")) return "profanity";
  return "policy_violation";
}

function reasonFor(category: string) {
  return category
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function extractModerationSignals(input: unknown): ModerationSignal[] {
  const signals: ModerationSignal[] = [];
  const visit = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    const record = value as Record<string, unknown>;
    const rawClass = record.class ?? record.class_name ?? record.label ?? record.category ?? record.name;
    const rawScore = record.score ?? record.confidence ?? record.value ?? record.severity;

    if (typeof rawClass === "string" && typeof rawScore === "number" && Number.isFinite(rawScore)) {
      signals.push({ className: normalizedClass(rawClass), score: rawScore });
    }

    Object.values(record).forEach(visit);
  };

  visit(input);
  return signals;
}

export function evaluateModerationSignals(input: unknown): ModerationPolicyResult {
  const signals = extractModerationSignals(input)
    .filter((signal) => signal.score > 0 && !isSafeClass(signal.className))
    .sort((a, b) => b.score - a.score);

  let best: ModerationSignal | null = null;
  let severity: ModerationPolicyResult["severity"] = "none";
  let points = 0;

  for (const signal of signals) {
    const className = signal.className;
    const severe = SEVERE_TERMS.some((term) => className.includes(term));
    const standard = STANDARD_TERMS.some((term) => className.includes(term));
    const mild = MILD_TERMS.some((term) => className.includes(term));

    if (severe && signal.score >= 0.85) {
      best = signal;
      severity = "severe";
      points = 5;
      break;
    }

    if (standard && signal.score >= 0.9) {
      best = signal;
      severity = "standard";
      points = 3;
      break;
    }

    if (!best && mild && signal.score >= 0.95) {
      best = signal;
      severity = "mild";
      points = 1;
    }
  }

  const category = best ? categoryFor(best.className) : null;

  return {
    category,
    maxScore: best?.score ?? 0,
    points,
    reason: category ? reasonFor(category) : null,
    shouldReject: points > 0,
    severity,
    signals,
  };
}

export function moderationMetadata(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? {})) as Prisma.InputJsonValue;
}

