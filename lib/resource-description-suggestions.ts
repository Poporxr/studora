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
  /^(?:[a-z][a-z\s-]{2,40}:){1,}|[{}•●]|(?:\b[a-z][a-z\s-]{2,40}\s*[:−-]\s*){2,}/i;
// Backstop: a real description names the resource itself (its type, subject, or use).
// If none of these show up, it's probably a restated fact rather than a description.
// Tune this list based on what your `rejected generated text` warn logs show over time.
const resourceMetaPattern =
  /\b(notes?|slides?|lecture|exam|midterm|final|quiz|test|homework|assignment|worksheet|guide|review|cheat sheet|summary|chapter|textbook|syllabus|problem set|solutions?|handout|packet|workbook|module|tutorial|outline|presentation|deck|covering|covers|useful for|good for)\b/i;
// gpt-oss and qwen3 models on Groq are reasoning models: they spend part of the
// completion budget on an internal chain-of-thought before writing the answer.
// reasoning_effort only applies to these families, so gate it behind a model check.
const REASONING_MODEL_PATTERN = /^(?:openai\/gpt-oss|qwen\/qwen3)/i;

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

  if (!resourceMetaPattern.test(value)) {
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

  if (!next || next === previous) {
    return false;
  }

  const previousWords = new Set(previous.split(" ").filter((word) => word.length > 3));
  const nextWords = next.split(" ").filter((word) => word.length > 3);

  if (previousWords.size === 0 || nextWords.length === 0) {
    return true;
  }

  const sharedCount = nextWords.filter((word) => previousWords.has(word)).length;

  return sharedCount / nextWords.length < 0.95;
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
    chunks
      ? `Supporting excerpts — evidence only, do not summarize these directly:\n${chunks}`
      : null,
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
    "Retrieved document chunks for retry. Use these as evidence only; do not copy their headings, labels, glossary formatting, or sentence structure, and do not summarize a single excerpt directly — describe the resource as a whole.",
    chunks,
  ]
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n\n")
    .slice(0, MAX_AGENT_CONTEXT_LENGTH);
}

// Small models follow contrastive examples far more reliably than prose rules alone.
// The first pair is built directly from the bad output we were getting, so the model
// sees the exact failure mode ("restated a fact") next to the fix ("described the file").
const DESCRIPTION_FEW_SHOT_EXAMPLES: Array<
  { content: string; role: "assistant" } | { content: string; role: "user" }
> = [
  {
    role: "user",
    content:
      "Document context for the description agent:\n\nFile name: networking-week4-slides.pdf\nDocument outline:\n- digital signaling\n- encoding schemes\nSupporting excerpts — evidence only, do not summarize these directly:\n[page 3, digital signaling]\ndigital signaling turns a source into a sequence of voltage pulses that represent data bits for efficient transmission.",
  },
  {
    role: "assistant",
    content:
      "lecture slides on digital signaling and encoding for a networking course, useful for reviewing how data gets converted into transmittable signals",
  },
  {
    role: "user",
    content:
      "Document context for the description agent:\n\nFile name: bio201-midterm-2023.pdf\nDocument outline:\n- cell structure\n- mitosis\nSupporting excerpts — evidence only, do not summarize these directly:\n[page 1]\nquestion 1: label the parts of the plant cell shown below...",
  },
  {
    role: "assistant",
    content:
      "past midterm exam for an intro biology course covering cell structure and mitosis, good for practicing before a similar test",
  },
];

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
    // Reasoning models spend part of this budget on internal chain-of-thought before
    // writing the answer, so keep enough headroom that the real sentence never gets cut.
    max_completion_tokens: 500,
    ...(REASONING_MODEL_PATTERN.test(model)
      ? { reasoning_effort: "low" as const }
      : {}),
    messages: [
      {
        role: "system",
        content:
          "You are Studora's resource description agent. Given excerpts from an uploaded academic file, write one accurate, student-facing sentence that describes the resource itself for a public feed — not a fact, definition, or answer taken from inside it. A bad description restates something the document says, like a definition or answer pulled from one page. A good description names what kind of resource it is (lecture notes, past exam, cheat sheet, slide deck, homework, solved problem set, study guide, textbook excerpt, syllabus, and so on), the subject or course area it covers, and — only if it fits naturally — why it's useful (good for review, practice, or exam prep). Synthesize across the whole context, not a single excerpt. Make it sound natural and human, like a student captioning their own upload. Never copy headings, glossary labels, chunk text, table rows, OCR headers, ID lists, or raw extraction artifacts. It is okay to mention real subject terms from the document, but always fold them into a fresh sentence about the resource, never as a standalone fact. Use only the provided context. Do not invent authors, dates, chapters, grades, or outcomes. Do not begin with generic phrases like 'this resource is about', 'this document covers', or 'this material provides'. Write entirely in lowercase. Do not use title case, all caps, emojis, decorative symbols, escaped unicode, markdown, bullets, or quotes. Output one natural sentence only, under 300 characters.",
      },
      ...DESCRIPTION_FEW_SHOT_EXAMPLES,
      ...(previousDescription
        ? [
            {
              role: "user" as const,
              content: `previous saved description, do not reuse this wording:\n\n${previousDescription}`,
            },
          ]
        : []),
      ...(attempt > 1
        ? [
            {
              role: "user" as const,
              content:
                "the previous generated answer was rejected because it copied source text, reused old wording, or did not read like a natural student-facing summary. write a cleaner different version.",
            },
          ]
        : []),
      {
        role: "user",
        content: `Document context for the description agent:\n\n${agentContext}`,
      },
    ],
    model,
    presence_penalty: previousDescription ? 0.55 : 0.35,
    temperature: previousDescription ? 0.82 : 0.55 + (attempt - 1) * 0.1,
  });
  const text = response.choices[0]?.message?.content;
  const description = text ? cleanDescription(text) : "";
  const isUsable = description ? isUsableGeneratedDescription(description) : false;
  const isDifferent = isMeaningfullyDifferent(
    description,
    options.previousDescription,
  );

  if (description && (!isUsable || !isDifferent)) {
    console.warn("[resource-description-suggestion] rejected generated text", {
      attempt,
      isDifferent,
      isUsable,
      preview: description.slice(0, 180),
      uploadedDocumentId: options.uploadedDocumentId,
    });
  }

  return description && isUsable && isDifferent ? description : null;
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
    return {
      reason: "The document has no processed chunks or summaries yet.",
      status: "skipped",
    };
  }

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

  return {
    description: generatedDescription,
    status: "generated",
    suggestion,
  };
}
