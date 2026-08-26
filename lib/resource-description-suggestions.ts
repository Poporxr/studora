import Groq from "groq-sdk";

import { Prisma, SubmissionStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

const MAX_DESCRIPTION_LENGTH = 300;
const MAX_AGENT_CONTEXT_LENGTH = 7000;
const emojiPattern =
  /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{200D}\u{FE0F}]/gu;
const mojibakePattern = /(?:â[\u0080-\u00BF]?|�|\\u[0-9a-fA-F]{4})/g;
const genericPrefixPattern =
  /^(?:this\s+(?:resource|document|material|report)\s+(?:is\s+)?(?:about|covers|contains|provides|explains)\s+|the\s+(?:resource|document|material|report)\s+(?:is\s+)?(?:about|covers|contains|provides|explains)\s+)/i;
const extractionArtifactPattern =
  /\b(?:document start|document end|id-number|average work time|total work days)\b/i;
const copiedOutlinePattern =
  /^(?:[a-z][a-z\s-]{2,40}:){1,}|[{}•●]|(?:\b[a-z][a-z\s-]{2,40}\s*[:−-]\s*){2,}/i;

type DescriptionSuggestionResult =
  | {
      description: string;
      reason?: never;
      status: "generated";
      suggestion: {
        description: string;
        generatedAt: string;
        model: string;
        source: string;
      };
    }
  | {
      description?: never;
      reason: string;
      status: "skipped";
      suggestion?: never;
    };

function asRecord(
  value: Prisma.JsonValue | null | undefined,
): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : {};
}

function cleanDescription(value: string) {
  const cleaned = value
    .replace(emojiPattern, "")
    .replace(mojibakePattern, "")
    .replace(/^[\s"'`*_:-]+|[\s"'`*_:-]+$/g, "")
    .replace(genericPrefixPattern, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("en-US")
    .slice(0, MAX_DESCRIPTION_LENGTH);

  if (cleaned.length < MAX_DESCRIPTION_LENGTH) {
    return cleaned;
  }

  return cleaned.replace(/\s+\S*$/, "").trim();
}

function isUsableGeneratedDescription(value: string) {
  if (value.length < 35) {
    return false;
  }

  if (extractionArtifactPattern.test(value)) {
    return false;
  }

  if (copiedOutlinePattern.test(value)) {
    return false;
  }

  if ((value.match(/\b\d{5,}\b/g) ?? []).length > 2) {
    return false;
  }

  return true;
}

function normalizeForComparison(value: string | null | undefined) {
  return value
    ? cleanDescription(value).replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim()
    : "";
}

function isMeaningfullyDifferent(value: string, previousValue?: string | null) {
  const previous = normalizeForComparison(previousValue);

  if (!previous) {
    return true;
  }

  const next = normalizeForComparison(value);

  return Boolean(next && next !== previous);
}

function getBalancedChunks(
  chunks: Array<{
    chunkIndex: number;
    contentPreview: string | null;
    heading: string | null;
    pageEnd: number | null;
    pageStart: number | null;
    sectionId: string | null;
    text: string;
  }>,
) {
  const selected: typeof chunks = [];
  const seenSections = new Set<string>();

  for (const chunk of chunks) {
    const key = chunk.sectionId ?? `chunk-${chunk.chunkIndex}`;
    if (seenSections.has(key)) continue;
    selected.push(chunk);
    seenSections.add(key);
    if (selected.length >= 14) return selected;
  }

  for (const chunk of chunks) {
    if (selected.includes(chunk)) continue;
    selected.push(chunk);
    if (selected.length >= 14) return selected;
  }

  return selected;
}

function buildDescriptionAgentContext(input: {
  chunks: Array<{
    chunkIndex: number;
    contentPreview: string | null;
    heading: string | null;
    pageEnd: number | null;
    pageStart: number | null;
    sectionId: string | null;
    text: string;
  }>;
  fileName: string;
  sections: Array<{
    level: number;
    pageEnd: number | null;
    pageStart: number | null;
    title: string;
  }>;
  summaries: Array<{
    keyPoints: string[];
    kind: string;
    summary: string;
    title: string | null;
  }>;
}) {
  const sections = input.sections
    .slice(0, 30)
    .map((section) => {
      const page =
        section.pageStart && section.pageEnd
          ? ` pages ${section.pageStart}-${section.pageEnd}`
          : section.pageStart
            ? ` page ${section.pageStart}`
            : "";

      return `${"  ".repeat(Math.max(section.level - 1, 0))}- ${section.title}${page}`;
    })
    .join("\n");
  const summaries = input.summaries
    .map((summary) => {
      const title = summary.title ? `${summary.title}: ` : "";
      const points =
        summary.keyPoints.length > 0
          ? ` Key points: ${summary.keyPoints.slice(0, 6).join("; ")}`
          : "";

      return `[${summary.kind}] ${title}${summary.summary}${points}`;
    })
    .join("\n\n");
  const chunks = getBalancedChunks(input.chunks)
    .map((chunk) => {
      const page =
        chunk.pageStart && chunk.pageEnd
          ? `pages ${chunk.pageStart}-${chunk.pageEnd}`
          : chunk.pageStart
            ? `page ${chunk.pageStart}`
            : `chunk ${chunk.chunkIndex + 1}`;
      const heading = chunk.heading ? `, ${chunk.heading}` : "";
      const text = chunk.contentPreview ?? chunk.text;

      return `[${page}${heading}]\n${text}`;
    })
    .join("\n\n---\n\n");

  return [
    `File name: ${input.fileName}`,
    sections ? `Document outline:\n${sections}` : null,
    summaries ? `Prepared summaries:\n${summaries}` : null,
    chunks ? `Representative document excerpts:\n${chunks}` : null,
  ]
    .filter(Boolean)
    .map((value) => value!.trim())
    .filter(Boolean)
    .join("\n\n")
    .slice(0, MAX_AGENT_CONTEXT_LENGTH);
}

function buildChunkRetryAgentContext(input: {
  chunks: Array<{
    chunkIndex: number;
    contentPreview: string | null;
    heading: string | null;
    pageEnd: number | null;
    pageStart: number | null;
    sectionId: string | null;
    text: string;
  }>;
  fileName: string;
}) {
  const chunks = getBalancedChunks(input.chunks)
    .slice(0, 18)
    .map((chunk) => {
      const page =
        chunk.pageStart && chunk.pageEnd
          ? `pages ${chunk.pageStart}-${chunk.pageEnd}`
          : chunk.pageStart
            ? `page ${chunk.pageStart}`
            : `chunk ${chunk.chunkIndex + 1}`;
      const heading = chunk.heading ? `, ${chunk.heading}` : "";
      const text = (chunk.contentPreview ?? chunk.text)
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 900);

      return `[${page}${heading}]\n${text}`;
    })
    .join("\n\n---\n\n");

  return [
    `File name: ${input.fileName}`,
    "Retrieved document chunks for retry. Use these as evidence only; do not copy their headings, labels, glossary formatting, or sentence structure.",
    chunks,
  ]
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n\n")
    .slice(0, MAX_AGENT_CONTEXT_LENGTH);
}

function stripJsonFence(value: string) {
  return value
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function collectDescriptionCandidates(value: unknown, candidates: string[]) {
  if (typeof value === "string") {
    candidates.push(value);
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectDescriptionCandidates(item, candidates);
    }
    return;
  }

  if (!value || typeof value !== "object") {
    return;
  }

  const record = value as Record<string, unknown>;

  for (const key of ["descriptions", "candidates", "options"]) {
    collectDescriptionCandidates(record[key], candidates);
  }

  for (const key of ["description", "summary", "text"]) {
    if (typeof record[key] === "string") {
      candidates.push(record[key]);
    }
  }
}

function parseDescriptionCandidates(value: string) {
  const candidates: string[] = [];
  const jsonText = stripJsonFence(value);

  try {
    collectDescriptionCandidates(JSON.parse(jsonText), candidates);
  } catch {
    for (const line of value.split(/\n+/)) {
      const candidate = line.replace(/^\s*(?:[-*]|\d+[.)])\s*/, "").trim();

      if (candidate) {
        candidates.push(candidate);
      }
    }
  }

  return candidates
    .map(cleanDescription)
    .filter(Boolean)
    .filter((candidate, index, list) => list.indexOf(candidate) === index);
}

async function generateDescriptionWithAgent(
  agentContext: string,
  options: {
    attempt?: number;
    previousDescription?: string | null;
    uploadedDocumentId?: string;
  } = {},
) {
  const apiKey = process.env.POST_DESCRIPTION_AI ?? process.env.SAGE_GROQ_API_KEY;

  if (!apiKey || !agentContext.trim()) {
    console.warn("[resource-description-suggestion] missing generation input", {
      hasAgentContext: Boolean(agentContext.trim()),
      hasApiKey: Boolean(apiKey),
      uploadedDocumentId: options.uploadedDocumentId,
    });
    return null;
  }

  const groq = new Groq({ apiKey });
  const model =
    process.env.POST_DESCRIPTION_MODEL ??
    process.env.SAGE_FAST_GROQ_MODEL ??
    process.env.SAGE_GROQ_MODEL ??
    "openai/gpt-oss-20b";
  const attempt = Math.max(options.attempt ?? 1, 1);
  const previousDescription = normalizeForComparison(options.previousDescription);
  const response = await groq.chat.completions.create({
    max_completion_tokens: 240,
    messages: [
      {
        role: "system",
        content:
          'you are studora\'s resource description agent. generate short post descriptions the way chat apps generate chat titles: infer the core topic from the context, then write fresh human wording. use the chunks only as context; never return a chunk, heading list, glossary dump, table row, ocr header, id list, or raw extraction artifact. mention real subject terms when useful, but rewrite them into natural student-facing sentences. do not invent authors, dates, answers, chapters, or outcomes. every description must be entirely lowercase, one sentence, under 300 characters, and must not use emojis, markdown, bullets, quotes, or all caps. return json only in this shape: {"descriptions":["candidate one","candidate two","candidate three","candidate four"]}.',
      },
      ...(previousDescription
        ? [
            {
              role: "user" as const,
              content: `previous saved description, do not reuse this exact wording:\n\n${previousDescription}`,
            },
          ]
        : []),
      ...(attempt > 1
        ? [
            {
              role: "user" as const,
              content:
                "the earlier answer was not accepted. write different natural descriptions from the context without copying labels or source wording.",
            },
          ]
        : []),
      {
        role: "user",
        content: `write four different descriptions for this processed document context:\n\n${agentContext}`,
      },
    ],
    model,
    presence_penalty: previousDescription ? 0.55 : 0.35,
    temperature: previousDescription ? 0.82 : 0.55 + (attempt - 1) * 0.1,
  });
  const text = response.choices[0]?.message?.content ?? "";
  const candidates = parseDescriptionCandidates(text);

  console.info("[resource-description-suggestion] generated candidates", {
    attempt,
    candidateCount: candidates.length,
    uploadedDocumentId: options.uploadedDocumentId,
  });

  for (const description of candidates) {
    const isUsable = isUsableGeneratedDescription(description);
    const isDifferent = isMeaningfullyDifferent(
      description,
      options.previousDescription,
    );

    if (isUsable && isDifferent) {
      return description;
    }

    console.warn("[resource-description-suggestion] rejected generated text", {
      attempt,
      isDifferent,
      isUsable,
      preview: description.slice(0, 180),
      uploadedDocumentId: options.uploadedDocumentId,
    });
  }

  console.warn("[resource-description-suggestion] no candidate accepted", {
    attempt,
    rawPreview: text.slice(0, 220),
    uploadedDocumentId: options.uploadedDocumentId,
  });

  return null;
}

export async function suggestResourceDescriptionForUploadedDocument(
  uploadedDocumentId: string,
  options: { overwriteExisting?: boolean; previousDescription?: string | null } = {},
): Promise<DescriptionSuggestionResult> {
  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: {
          chunkIndex: true,
          contentPreview: true,
          heading: true,
          pageEnd: true,
          pageStart: true,
          sectionId: true,
          text: true,
        },
        take: 80,
      },
      fileName: true,
      id: true,
      metadata: true,
      sections: {
        orderBy: { sortOrder: "asc" },
        select: {
          level: true,
          pageEnd: true,
          pageStart: true,
          title: true,
        },
        take: 50,
      },
      summaries: {
        orderBy: [{ kind: "asc" }, { createdAt: "asc" }],
        select: { keyPoints: true, kind: true, summary: true, title: true },
        take: 8,
      },
    },
  });

  if (!document || (document.chunks.length === 0 && document.summaries.length === 0)) {
    console.warn("[resource-description-suggestion] no processed context", {
      hasDocument: Boolean(document),
      uploadedDocumentId,
    });

    return {
      reason: "The document has no processed chunks or summaries yet.",
      status: "skipped",
    };
  }

  console.info("[resource-description-suggestion] started", {
    chunkCount: document.chunks.length,
    hasPreviousDescription: Boolean(options.previousDescription?.trim()),
    sectionCount: document.sections.length,
    summaryCount: document.summaries.length,
    uploadedDocumentId,
  });

  const agentContexts = [
    buildDescriptionAgentContext(document),
    buildChunkRetryAgentContext(document),
    buildChunkRetryAgentContext({
      ...document,
      chunks: [...document.chunks].reverse(),
    }),
  ];
  let generatedDescription: string | null = null;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    generatedDescription = await generateDescriptionWithAgent(agentContexts[attempt - 1], {
      attempt,
      previousDescription: options.previousDescription,
      uploadedDocumentId,
    }).catch((error) => {
      console.error("[resource-description-suggestion] LLM generation failed", {
        attempt,
        error: error instanceof Error ? error.message : error,
        uploadedDocumentId,
      });
      return null;
    });

    if (generatedDescription) {
      break;
    }
  }

  if (!generatedDescription) {
    console.warn("[resource-description-suggestion] skipped after attempts", {
      chunkCount: document.chunks.length,
      sectionCount: document.sections.length,
      summaryCount: document.summaries.length,
      uploadedDocumentId,
    });

    return {
      reason:
        "The description agent did not return a usable summary. No raw document chunk was saved as a fallback.",
      status: "skipped",
    };
  }

  const suggestion = {
    description: generatedDescription,
    generatedAt: new Date().toISOString(),
    model:
      process.env.POST_DESCRIPTION_MODEL ??
      process.env.SAGE_FAST_GROQ_MODEL ??
      process.env.SAGE_GROQ_MODEL ??
      "openai/gpt-oss-20b",
    source: "post-description-ai",
  };

  await prisma.$transaction([
    prisma.uploadedDocument.update({
      where: { id: uploadedDocumentId },
      data: {
        metadata: {
          ...asRecord(document.metadata),
          resourceDescriptionSuggestion: suggestion,
        },
      },
    }),
    prisma.resourceSubmission.updateMany({
      where: {
        deletedAt: null,
        files: { some: { uploadedDocumentId } },
        ...(options.overwriteExisting
          ? {}
          : { OR: [{ description: null }, { description: "" }] }),
        status: {
          in: [
            SubmissionStatus.SUBMITTED,
            SubmissionStatus.UNDER_REVIEW,
            SubmissionStatus.CHANGES_REQUESTED,
          ],
        },
      },
      data: { description: generatedDescription },
    }),
  ]);

  console.info("[resource-description-suggestion] saved", {
    descriptionPreview: generatedDescription.slice(0, 180),
    uploadedDocumentId,
  });

  return {
    description: generatedDescription,
    status: "generated",
    suggestion,
  };
}
