export const blockedWords = [
  "anal",
  "arse",
  "asshole",
  "bastard",
  "bitch",
  "blowjob",
  "boobs",
  "cock",
  "cum",
  "cunt",
  "dick",
  "fag",
  "faggot",
  "fuck",
  "fucker",
  "fucking",
  "hoe",
  "horny",
  "motherfucker",
  "nigga",
  "nigger",
  "nude",
  "nudes",
  "penis",
  "porn",
  "porno",
  "pussy",
  "rape",
  "rapist",
  "sex",
  "shit",
  "slut",
  "sperm",
  "tits",
  "vagina",
  "whore",
  "xxx",
] as const;

export const reservedUsernames = [
  "abuse",
  "account",
  "accounts",
  "admin",
  "administrator",
  "api",
  "auth",
  "billing",
  "blog",
  "clerk",
  "contact",
  "dashboard",
  "email",
  "faculty",
  "founder",
  "help",
  "legal",
  "login",
  "logout",
  "mail",
  "moderator",
  "news",
  "notifications",
  "official",
  "owner",
  "payments",
  "postmaster",
  "privacy",
  "profile",
  "prisma",
  "register",
  "resource",
  "resources",
  "root",
  "search",
  "security",
  "settings",
  "signup",
  "staff",
  "student",
  "students",
  "studora",
  "support",
  "system",
  "teacher",
  "teachers",
  "team",
  "terms",
  "upload",
  "uploads",
  "user",
  "users",
  "verification",
  "verify",
  "webmaster",
  "www",
  "no-reply",
  "noreply",
] as const;

type ValidationResult =
  | { ok: true; value: string }
  | { ok: false; message: string };

export class StudentContentPolicyError extends Error {
  status = 400;

  constructor(message: string) {
    super(message);
    this.name = "StudentContentPolicyError";
  }
}

const emailLikePattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const emojiPattern =
  /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{200D}\u{FE0F}]/u;
const zeroWidthPattern = /[\u200B-\u200D\uFEFF]/g;
const usernamePattern = /^[a-zA-Z0-9_.-]*$/;
const matricNumberPattern = /^[A-Z0-9/_-]+$/;

const leetMap: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  "$": "s",
  "!": "i",
  "|": "i",
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizePolicyText(value: string) {
  return value.normalize("NFKC").replace(zeroWidthPattern, "").toLowerCase();
}

function compactForPolicy(value: string) {
  return normalizePolicyText(value)
    .replace(/[013457@$!|]/g, (character) => leetMap[character] ?? character)
    .replace(/[^a-z0-9]/g, "");
}

function findBlockedWord(value: string, options: { compact?: boolean } = {}) {
  const normalized = normalizePolicyText(value);

  for (const word of blockedWords) {
    const wordPattern = new RegExp(
      `(^|[^a-z0-9])${escapeRegExp(word)}([^a-z0-9]|$)`,
      "i",
    );

    if (wordPattern.test(normalized)) {
      return word;
    }
  }

  if (!options.compact) {
    return null;
  }

  const compacted = compactForPolicy(value);

  return blockedWords.find((word) => compacted.includes(word)) ?? null;
}

function isReservedIdentifier(value: string) {
  const normalized = normalizePolicyText(value).replace(/^@+/, "");
  const identifier = normalized.replace(/[^a-z0-9._-]/g, "");
  const compacted = identifier.replace(/[._-]+/g, "");

  return reservedUsernames.some(
    (reserved) => identifier === reserved || compacted === reserved,
  );
}

export function containsEmoji(value: string) {
  return emojiPattern.test(value);
}

export function validateDisplayNamePart(
  value: string,
  label: "First name" | "Last name" = "First name",
): ValidationResult {
  const trimmed = value.trim();

  if (!trimmed) {
    return { ok: false, message: `${label} is required.` };
  }

  if (containsEmoji(trimmed)) {
    return { ok: false, message: `${label} cannot contain emojis.` };
  }

  if (findBlockedWord(trimmed, { compact: true })) {
    return { ok: false, message: `${label} cannot contain profanity.` };
  }

  if (isReservedIdentifier(trimmed)) {
    return { ok: false, message: `${label} cannot use a reserved Studora name.` };
  }

  return { ok: true, value: trimmed };
}

export function validateUsernamePolicy(value: string): ValidationResult {
  const username = value.trim();

  if (!username) {
    return { ok: true, value: "" };
  }

  if (containsEmoji(username)) {
    return { ok: false, message: "Username cannot contain emojis." };
  }

  if (!usernamePattern.test(username)) {
    return {
      ok: false,
      message: "Use only letters, numbers, dots, underscores, or hyphens.",
    };
  }

  if (findBlockedWord(username, { compact: true })) {
    return { ok: false, message: "Username cannot contain profanity." };
  }

  if (isReservedIdentifier(username)) {
    return { ok: false, message: "This username is reserved." };
  }

  return { ok: true, value: username };
}

export function validateMatricNumberPolicy(value: string): ValidationResult {
  const matricNumber = value.replace(/\s+/g, "").trim().toUpperCase();

  if (!matricNumber) {
    return { ok: false, message: "Matric number is required." };
  }

  if (containsEmoji(value)) {
    return { ok: false, message: "Matric number cannot contain emojis." };
  }

  if (emailLikePattern.test(matricNumber)) {
    return { ok: false, message: "Enter your matric number, not an email address." };
  }

  if (!matricNumberPattern.test(matricNumber)) {
    return {
      ok: false,
      message: "Use only letters, numbers, slashes, underscores, or hyphens.",
    };
  }

  if (findBlockedWord(matricNumber, { compact: true })) {
    return { ok: false, message: "Matric number cannot contain profanity." };
  }

  if (isReservedIdentifier(matricNumber)) {
    return { ok: false, message: "Matric number cannot use a reserved Studora name." };
  }

  return { ok: true, value: matricNumber };
}

export function validatePublicTextPolicy(
  value: string,
  label: string,
): ValidationResult {
  const trimmed = value.trim();

  if (!trimmed) {
    return { ok: true, value: trimmed };
  }

  if (containsEmoji(trimmed)) {
    return { ok: false, message: `${label} cannot contain emojis.` };
  }

  if (findBlockedWord(trimmed)) {
    return { ok: false, message: `${label} cannot contain profanity.` };
  }

  return { ok: true, value: trimmed };
}
