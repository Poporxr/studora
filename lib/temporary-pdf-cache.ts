import { randomUUID } from "crypto";

import redis from "@/lib/redis";

const CACHE_TTL_SECONDS = 7200; // 2 hours
const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "document",
  "explain",
  "from",
  "material",
  "more",
  "page",
  "pdf",
  "summarize",
  "that",
  "this",
  "what",
  "when",
  "where",
  "which",
  "with",
]);

type TemporaryPdfChunk = {
  content?: unknown;
  heading?: unknown;
  headingPath?: unknown;
  pageEnd?: unknown;
  pageStart?: unknown;
  text?: unknown;
};

export async function saveTemporaryPdfContext(chunks: unknown[], sections: unknown[], summaries: unknown[]) {
  const sessionId = randomUUID();
  
  if (!redis) {
    throw new Error("Redis is not available");
  }
  
  await redis.set(
    `temp-pdf:${sessionId}`,
    JSON.stringify({ chunks, sections, summaries }),
    { ex: CACHE_TTL_SECONDS }
  );
  
  return sessionId;
}

export async function getTemporaryPdfContext(sessionId: string) {
  if (!redis) {
    throw new Error("Redis is not available");
  }

  const data = await redis.get<string>(`temp-pdf:${sessionId}`);
  
  if (!data) return null;
  
  try {
    return typeof data === "string" ? JSON.parse(data) : data;
  } catch (err) {
    console.error("Failed to parse temporary PDF context", err);
    return null;
  }
}

function getTemporaryChunkText(chunk: TemporaryPdfChunk) {
  if (typeof chunk.text === "string") return chunk.text;
  if (typeof chunk.content === "string") return chunk.content;
  return "";
}

function getSearchTerms(message: string) {
  return message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term))
    .slice(0, 16);
}

function wantsDocumentWideContext(message: string) {
  const normalized = message.toLowerCase();

  return (
    normalized.includes("summarize") ||
    normalized.includes("overview") ||
    normalized.includes("entire pdf") ||
    normalized.includes("whole pdf") ||
    normalized.includes("main point") ||
    normalized.includes("main topic") ||
    normalized.includes("quiz me") ||
    normalized.includes("flashcard") ||
    normalized.includes("practice question")
  );
}

function scoreChunk(text: string, terms: string[]) {
  const normalized = text.toLowerCase();
  let score = 0;

  for (const term of terms) {
    let index = normalized.indexOf(term);
    while (index !== -1) {
      score += term.length > 5 ? 4 : 1;
      index = normalized.indexOf(term, index + term.length);
    }
  }

  return score;
}

function formatTemporaryChunk(chunk: TemporaryPdfChunk, text: string, index: number) {
  const headingPath = Array.isArray(chunk.headingPath)
    ? chunk.headingPath.filter((item): item is string => typeof item === "string")
    : [];
  const heading =
    typeof chunk.heading === "string" && chunk.heading.trim()
      ? chunk.heading.trim()
      : headingPath.length > 0
        ? headingPath.join(" > ")
        : "Unsectioned";
  const pageStart = typeof chunk.pageStart === "number" ? chunk.pageStart : null;
  const pageEnd = typeof chunk.pageEnd === "number" ? chunk.pageEnd : null;
  const page =
    pageStart && pageEnd
      ? `pages ${pageStart}-${pageEnd}`
      : pageStart
        ? `page ${pageStart}`
        : `chunk ${index + 1}`;

  return `[Source ${index + 1}, ${page}, ${heading}]\n${text}`;
}

export function selectTemporaryPdfContext({
  chunks,
  maxChars,
  message,
}: {
  chunks: TemporaryPdfChunk[];
  maxChars: number;
  message: string;
}) {
  const normalizedChunks = chunks
    .map((chunk, index) => ({
      chunk,
      index,
      text: getTemporaryChunkText(chunk).trim(),
    }))
    .filter((chunk) => chunk.text.length > 0);

  if (normalizedChunks.length === 0) return "";

  const selected = wantsDocumentWideContext(message)
    ? normalizedChunks.filter((_chunk, index) => index % Math.max(1, Math.floor(normalizedChunks.length / 10)) === 0)
    : normalizedChunks
        .map((chunk) => ({ ...chunk, score: scoreChunk(chunk.text, getSearchTerms(message)) }))
        .filter((chunk) => chunk.score > 0)
        .sort((first, second) => second.score - first.score || first.index - second.index);

  const candidates = selected.length > 0 ? selected : normalizedChunks;
  const contextParts: string[] = [];
  let totalLength = 0;

  for (const candidate of candidates) {
    const formatted = formatTemporaryChunk(candidate.chunk, candidate.text, candidate.index);
    const nextLength = totalLength + formatted.length + (contextParts.length > 0 ? 5 : 0);

    if (nextLength > maxChars) {
      if (contextParts.length === 0) {
        contextParts.push(formatted.slice(0, maxChars).trim());
      }
      break;
    }

    contextParts.push(formatted);
    totalLength = nextLength;

    if (contextParts.length >= 10) break;
  }

  return contextParts.join("\n\n---\n\n").trim();
}
