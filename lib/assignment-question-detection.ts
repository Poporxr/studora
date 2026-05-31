export type DetectedAssignmentQuestion = {
  label: string;
  preview: string;
};

const QUESTION_START_PATTERN =
  /(?:^|\n)\s*(?:question\s*\d+|q\s*\d+|\d+[\).:-]|[a-z][\).:-]|[ivxlcdm]+[\).:-])\s+/gi;
const COMMAND_START_PATTERN =
  /^(?:explain|discuss|compare|contrast|differentiate|analy[sz]e|evaluate|assess|define|describe|state|list|identify|outline|summari[sz]e|calculate|solve|show|prove|justify|critically\s+(?:discuss|evaluate|assess|analy[sz]e)|to\s+what\s+extent|how|why|what|when|where|which)\b/i;
const GIVEN_PROMPT_PATTERN =
  /^given\b.*\b(?:represent|sketch|draw|plot|calculate|solve|find|determine|show|prove|explain|discuss|compare|encode|decode)\b/i;
const USING_PROMPT_PATTERN =
  /^using\b.*\b(?:example|examples|discuss|explain|compare|differentiate|analy[sz]e|evaluate|calculate|solve|show)\b/i;
const MAX_UNNUMBERED_PROMPT_WORDS = 45;

function cleanPreview(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function normalizePromptLine(value: string) {
  return cleanPreview(value).replace(/^[\s>*•\-–—.]+/, "").trim();
}

function toPreview(value: string) {
  const preview = cleanPreview(value);

  return preview.length > 120 ? `${preview.slice(0, 117).trim()}...` : preview;
}

function wordCount(value: string) {
  return cleanPreview(value).split(/\s+/).filter(Boolean).length;
}

function isPromptLike(value: string) {
  const line = normalizePromptLine(value);

  if (line.length < 18 || line.length > 320) {
    return false;
  }

  if (wordCount(line) > MAX_UNNUMBERED_PROMPT_WORDS) {
    return false;
  }

  return (
    COMMAND_START_PATTERN.test(line) ||
    GIVEN_PROMPT_PATTERN.test(line) ||
    USING_PROMPT_PATTERN.test(line) ||
    /[?]$/.test(line)
  );
}

export function detectAssignmentQuestions(text: string): DetectedAssignmentQuestion[] {
  const trimmed = text.trim();

  if (!trimmed) return [];

  const matches = Array.from(trimmed.matchAll(QUESTION_START_PATTERN));

  if (matches.length >= 2) {
    return matches.slice(0, 6).map((match, index) => {
      const start = match.index ?? 0;
      const end = matches[index + 1]?.index ?? trimmed.length;
      const block = trimmed.slice(start, end);

      return {
        label: `Question ${index + 1}`,
        preview: toPreview(block),
      };
    });
  }

  const questionLines = trimmed
    .split(/\n+/)
    .map((line) => normalizePromptLine(line))
    .filter(isPromptLike);

  if (questionLines.length >= 2) {
    return questionLines.slice(0, 6).map((line, index) => ({
      label: `Question ${index + 1}`,
      preview: toPreview(line),
    }));
  }

  const questionBlocks = trimmed
    .split(/\n{2,}/)
    .map((block) => normalizePromptLine(block))
    .filter(isPromptLike);

  if (questionBlocks.length >= 2) {
    return questionBlocks.slice(0, 6).map((block, index) => ({
      label: `Question ${index + 1}`,
      preview: toPreview(block),
    }));
  }

  return [];
}

export function hasMultipleAssignmentQuestions(text: string) {
  return detectAssignmentQuestions(text).length > 1;
}
