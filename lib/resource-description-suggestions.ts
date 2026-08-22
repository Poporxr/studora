import Groq from "groq-sdk";

import { Prisma, SubmissionStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

const MAX_DESCRIPTION_LENGTH = 300;
const MAX_SOURCE_TEXT_LENGTH = 4000;
const emojiPattern =
  /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{200D}\u{FE0F}]/gu;
const mojibakePattern = /(?:â[\u0080-\u00BF]?|�|\\u[0-9a-fA-F]{4})/g;
const genericPrefixPattern =
  /^(?:this\s+(?:resource|document|material|report)\s+(?:is\s+)?(?:about|covers|contains|provides|explains)\s+|the\s+(?:resource|document|material|report)\s+(?:is\s+)?(?:about|covers|contains|provides|explains)\s+)/i;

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
    .slice(0, MAX_DESCRIPTION_LENGTH);

  if (cleaned.length < MAX_DESCRIPTION_LENGTH) {
    return cleaned;
  }

  return cleaned.replace(/\s+\S*$/, "").trim();
}

function buildDescription(input: {
  chunks: Array<{ contentPreview: string | null; text: string }>;
  summaries: Array<{ summary: string }>;
}) {
  const summary = input.summaries.find(
    (item) => item.summary.trim().length > 0,
  )?.summary;
  const chunkPreview = input.chunks.find((chunk) =>
    (chunk.contentPreview ?? chunk.text).trim().length > 0,
  );
  const source = summary ?? chunkPreview?.contentPreview ?? chunkPreview?.text ?? "";

  return cleanDescription(source);
}

function buildSourceText(input: {
  chunks: Array<{ contentPreview: string | null; text: string }>;
  summaries: Array<{ summary: string }>;
}) {
  return [
    ...input.summaries.map((item) => item.summary),
    ...input.chunks.map((chunk) => chunk.contentPreview ?? chunk.text),
  ]
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n\n")
    .slice(0, MAX_SOURCE_TEXT_LENGTH);
}

async function generateDescriptionWithLlm(sourceText: string) {
  const apiKey = process.env.POST_DESCRIPTION_AI;

  if (!apiKey || !sourceText.trim()) {
    return null;
  }

  const groq = new Groq({ apiKey });
  const model =
    process.env.POST_DESCRIPTION_MODEL ??
    process.env.SAGE_FAST_GROQ_MODEL ??
    process.env.SAGE_GROQ_MODEL ??
    "openai/gpt-oss-20b";
  const response = await groq.chat.completions.create({
    max_completion_tokens: 90,
    messages: [
      {
        role: "system",
        content:
          "Write one accurate student-facing description for an uploaded academic resource. Use only the provided document text. Be specific to the report, notes, past questions, lab work, or lecture content shown. Do not invent authors, dates, answers, chapters, or outcomes. Do not begin with generic phrases like 'This resource is about', 'This document covers', or 'This material provides'. Do not use emojis, decorative symbols, escaped unicode, markdown, bullets, or quotes. Output one natural sentence only, under 300 characters.",
      },
      {
        role: "user",
        content: `Document text:\n\n${sourceText}`,
      },
    ],
    model,
    temperature: 0.2,
  });
  const text = response.choices[0]?.message?.content;

  return text ? cleanDescription(text) : null;
}

export async function suggestResourceDescriptionForUploadedDocument(
  uploadedDocumentId: string,
  options: { overwriteExisting?: boolean } = {},
): Promise<DescriptionSuggestionResult> {
  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: { contentPreview: true, text: true },
        take: 8,
      },
      id: true,
      metadata: true,
      summaries: {
        orderBy: [{ kind: "asc" }, { createdAt: "asc" }],
        select: { summary: true },
        take: 4,
      },
    },
  });

  if (!document || (document.chunks.length === 0 && document.summaries.length === 0)) {
    return {
      reason: "The document has no processed chunks or summaries yet.",
      status: "skipped",
    };
  }

  const fallbackDescription = buildDescription(document);
  const generatedDescription = await generateDescriptionWithLlm(
    buildSourceText(document),
  ).catch((error) => {
    console.error("[resource-description-suggestion] LLM generation failed", {
      error: error instanceof Error ? error.message : error,
      uploadedDocumentId,
    });
    return null;
  });
  const description = generatedDescription || fallbackDescription;

  if (!description) {
    return {
      reason: "No usable text was found in the processed document.",
      status: "skipped",
    };
  }

  const suggestion = {
    description,
    generatedAt: new Date().toISOString(),
    model: generatedDescription
      ? process.env.POST_DESCRIPTION_MODEL ??
        process.env.SAGE_FAST_GROQ_MODEL ??
        process.env.SAGE_GROQ_MODEL ??
        "openai/gpt-oss-20b"
      : "extractive-summary",
    source: generatedDescription ? "post-description-ai" : "processed-document",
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
      data: { description },
    }),
  ]);

  return {
    description,
    status: "generated",
    suggestion,
  };
}
