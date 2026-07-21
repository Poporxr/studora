import { containsEmoji } from "@/lib/student-content-policy";

type ValidationResult = { ok: true; value: string } | { ok: false; message: string };

const handlePattern = /^[a-zA-Z0-9._]{1,30}$/;

/** Strips a leading "@" and surrounding whitespace — "@ada_lovelace" and "ada_lovelace" both normalize the same way. */
function normalizeHandle(raw: string) {
  return raw.trim().replace(/^@+/, "");
}

export function validateSocialHandlePolicy(raw: string, label: "Instagram" | "X"): ValidationResult {
  const normalized = normalizeHandle(raw);

  if (!normalized) {
    return { ok: true, value: "" };
  }

  if (containsEmoji(normalized)) {
    return { ok: false, message: `${label} handle cannot contain emojis.` };
  }

  if (!handlePattern.test(normalized)) {
    return {
      ok: false,
      message: `${label} handle can only use letters, numbers, periods, and underscores.`,
    };
  }

  return { ok: true, value: normalized };
}
