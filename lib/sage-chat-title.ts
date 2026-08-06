const DEFAULT_SAGE_TITLE = "New chat";
const MAX_TITLE_LENGTH = 64;

const MOJIBAKE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\u00e2\u20ac\u2122/g, "'"],
  [/\u00e2\u20ac\u0153/g, '"'],
  [/\u00e2\u20ac\u009d/g, '"'],
  [/\u00e2\u20ac\u201d/g, "-"],
  [/\u00e2\u20ac\u201c/g, "-"],
  [/\u00e2\u20ac\u00a6/g, "..."],
  [/\u00c3\u00a9/g, "e"],
];

export function sanitizeSageHistoryText(value: string | null | undefined) {
  if (!value) return "";

  let next = value;
  for (const [pattern, replacement] of MOJIBAKE_REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }

  return next
    .replace(/```[\s\S]*?```/g, " code snippet ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/[*_~>#|]/g, "")
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildSageChatTitle(message: string | null | undefined) {
  const clean = sanitizeSageHistoryText(message);
  if (!clean) return DEFAULT_SAGE_TITLE;

  if (clean.length <= MAX_TITLE_LENGTH) return clean;

  const clipped = clean.slice(0, MAX_TITLE_LENGTH + 1);
  return `${clipped.slice(0, Math.max(0, clipped.lastIndexOf(" "))).trim() || clean.slice(0, MAX_TITLE_LENGTH)}...`;
}

export function shouldReplaceSageTitle(title: string | null | undefined) {
  const clean = sanitizeSageHistoryText(title);
  return !clean || clean.toLowerCase() === DEFAULT_SAGE_TITLE.toLowerCase();
}

export async function updateSageTitleFromUserMessage({
  message,
  title,
  toolSessionId,
  update,
}: {
  message: string;
  title: string | null | undefined;
  toolSessionId: string;
  update: (toolSessionId: string, title: string) => Promise<unknown>;
}) {
  if (!shouldReplaceSageTitle(title)) return;
  await update(toolSessionId, buildSageChatTitle(message));
}

export function getHistoryTitle({
  firstUserMessage,
  lastMessage,
  title,
}: {
  firstUserMessage?: string | null;
  lastMessage?: string | null;
  title?: string | null;
}) {
  if (!shouldReplaceSageTitle(title)) return buildSageChatTitle(title);
  return buildSageChatTitle(firstUserMessage || lastMessage || DEFAULT_SAGE_TITLE);
}
