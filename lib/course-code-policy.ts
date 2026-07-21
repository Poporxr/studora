import { containsEmoji, validatePublicTextPolicy } from "@/lib/student-content-policy";

type ValidationResult = { ok: true; value: string } | { ok: false; message: string };

// Nigerian course codes (NUC/NBTE/NCCE) are consistently "letters, then digits" —
// e.g. CSC101, GST111, EEE201. Letter-count varies a bit more across regulators
// than the 3-4 the original proposal assumed, so this is intentionally a little
// wider (2-5 letters, 3-4 digits) to avoid rejecting valid polytechnic/COE codes.
const courseCodePattern = /^[A-Z]{2,5}\d{3,4}$/;

/** Strips spaces/dashes/underscores and forces uppercase — "csc 101", "CSC-101", "csc_101" all normalize to "CSC101". */
export function normalizeCourseCode(raw: string): string {
  return raw.replace(/[\s_-]+/g, "").toUpperCase();
}

export function validateCourseCodePolicy(raw: string): ValidationResult {
  const normalized = normalizeCourseCode(raw);

  if (!normalized) {
    return { ok: false, message: "Course code is required." };
  }

  if (containsEmoji(raw)) {
    return { ok: false, message: "Course code cannot contain emojis." };
  }

  if (!courseCodePattern.test(normalized)) {
    return {
      ok: false,
      message: "Use a course code like CSC101 — letters followed by numbers.",
    };
  }

  return { ok: true, value: normalized };
}

export function validateCourseTitlePolicy(raw: string): ValidationResult {
  const trimmed = raw.trim();

  if (!trimmed) {
    return { ok: false, message: "Course title is required for a new course." };
  }

  if (trimmed.length < 3) {
    return { ok: false, message: "Course title must be at least 3 characters." };
  }

  if (trimmed.length > 120) {
    return { ok: false, message: "Course title must be 120 characters or fewer." };
  }

  const policyResult = validatePublicTextPolicy(trimmed, "Course title");

  if (!policyResult.ok) {
    return policyResult;
  }

  return { ok: true, value: trimmed };
}
