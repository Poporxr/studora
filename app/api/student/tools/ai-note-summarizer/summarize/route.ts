import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ToolKey,
  ToolSessionStatus,
  ToolTier,
  UserRole,
} from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";
import { checkAiNoteSummarizerAccess } from "@/lib/student-tool-access";
import {
  resolveResourceAiContext,
  resolveUploadedDocumentAiContext,
  type ResolvedResourceAiContext,
} from "@/lib/student-resource-ai-context";

export const runtime = "nodejs";

const MIN_INPUT_CHARS = 40;
const MAX_INPUT_CHARS = 10000;

const requestSchema = z
  .object({
    documentMode: z.boolean().optional(),
    input: z.string().trim().max(MAX_INPUT_CHARS).optional(),
    resourceId: z.string().trim().min(1).optional(),
    uploadedDocumentId: z.string().uuid().optional(),
  })
  .superRefine((value, context) => {
    if (value.resourceId || value.uploadedDocumentId) return;

    if (!value.input || value.input.length < MIN_INPUT_CHARS) {
      context.addIssue({
        code: "custom",
        message: "Paste at least 40 characters of notes to summarize.",
        path: ["input"],
      });
    }
  });

const textSummarySchema = z.object({
  mode: z.literal("text"),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  keyPoints: z.array(z.string().trim().min(1)).min(1),
  actionItems: z.array(z.string().trim().min(1)).min(1),
  readingMinutes: z.number().int().min(1),
});

const documentSummarySchema = z.object({
  mode: z.literal("document"),
  title: z.string().trim().min(1),
  overview: z.string().trim().min(1),
  sections: z
    .array(
      z.object({
        heading: z.string().trim().min(1),
        summary: z.string().trim().min(1),
        points: z.array(z.string().trim().min(1)).min(1),
      }),
    )
    .min(1),
  keyConcepts: z
    .array(
      z.object({
        term: z.string().trim().min(1),
        explanation: z.string().trim().min(1),
      }),
    )
    .min(1),
  examFocus: z.array(z.string().trim().min(1)).min(1),
  revisionChecklist: z.array(z.string().trim().min(1)).min(1),
  readingMinutes: z.number().int().min(1),
});

type TextSummary = z.infer<typeof textSummarySchema>;
type DocumentSummary = z.infer<typeof documentSummarySchema>;
type GeneratedSummary = TextSummary | DocumentSummary;

function buildTextGroqSchema() {
  return {
    type: "object",
    properties: {
      mode: { type: "string", enum: ["text"] },
      title: { type: "string" },
      summary: { type: "string" },
      keyPoints: {
        type: "array",
        items: { type: "string" },
      },
      actionItems: {
        type: "array",
        items: { type: "string" },
      },
      readingMinutes: { type: "integer" },
    },
    required: [
      "mode",
      "title",
      "summary",
      "keyPoints",
      "actionItems",
      "readingMinutes",
    ],
    additionalProperties: false,
  };
}

function buildDocumentGroqSchema() {
  return {
    type: "object",
    properties: {
      mode: { type: "string", enum: ["document"] },
      title: { type: "string" },
      overview: { type: "string" },
      sections: {
        type: "array",
        items: {
          type: "object",
          properties: {
            heading: { type: "string" },
            summary: { type: "string" },
            points: {
              type: "array",
              items: { type: "string" },
            },
          },
          required: ["heading", "summary", "points"],
          additionalProperties: false,
        },
      },
      keyConcepts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            term: { type: "string" },
            explanation: { type: "string" },
          },
          required: ["term", "explanation"],
          additionalProperties: false,
        },
      },
      examFocus: {
        type: "array",
        items: { type: "string" },
      },
      revisionChecklist: {
        type: "array",
        items: { type: "string" },
      },
      readingMinutes: { type: "integer" },
    },
    required: [
      "mode",
      "title",
      "overview",
      "sections",
      "keyConcepts",
      "examFocus",
      "revisionChecklist",
      "readingMinutes",
    ],
    additionalProperties: false,
  };
}

function getCompactSummary(generated: GeneratedSummary) {
  if (generated.mode === "text") {
    return {
      actionItems: generated.actionItems,
      keyPoints: generated.keyPoints,
      summary: generated.summary,
    };
  }

  return {
    actionItems: generated.revisionChecklist,
    keyPoints: [
      ...generated.sections.flatMap((section) => section.points).slice(0, 5),
      ...generated.examFocus.slice(0, 3),
    ].slice(0, 8),
    summary: generated.overview,
  };
}

function normalizeGeneratedSummary(generated: GeneratedSummary): GeneratedSummary {
  if (generated.mode === "text") {
    return {
      ...generated,
      actionItems: generated.actionItems.slice(0, 8),
      keyPoints: generated.keyPoints.slice(0, 10),
      summary: generated.summary.slice(0, 2400),
      title: generated.title.slice(0, 160),
    };
  }

  return {
    ...generated,
    examFocus: generated.examFocus.slice(0, 10),
    keyConcepts: generated.keyConcepts.slice(0, 12),
    overview: generated.overview.slice(0, 3000),
    revisionChecklist: generated.revisionChecklist.slice(0, 10),
    sections: generated.sections.slice(0, 8).map((section) => ({
      ...section,
      heading: section.heading.slice(0, 160),
      points: section.points.slice(0, 8),
      summary: section.summary.slice(0, 1200),
    })),
    title: generated.title.slice(0, 180),
  };
}

function normalizeReadingMinutes(generated: GeneratedSummary) {
  const maxMinutes = generated.mode === "document" ? 90 : 60;

  return Math.min(Math.max(generated.readingMinutes, 1), maxMinutes);
}

async function handlePost(request: Request) {
  const user = await getCurrentDbUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Students only." }, { status: 403 });
  }

  const limit = await rateLimit({
    key: `studora:ratelimit:ai-note-summarizer:${user.id}`,
    limit: 20,
    windowSeconds: 60 * 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Summary generation limit reached. Try again later." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  if (!process.env.AI_NOTE_SUMMARIZER_GROQ_API_KEY) {
    return NextResponse.json(
      { error: "AI note summarizer is temporarily unavailable." },
      { status: 500 },
    );
  }

  const payload = requestSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!payload.success) {
    return NextResponse.json(
      { error: "Paste at least 40 characters of notes to summarize." },
      { status: 400 },
    );
  }

  const { resourceId, uploadedDocumentId } = payload.data;
  let resourceContext: ResolvedResourceAiContext | null = null;

  if (resourceId) {
    try {
      resourceContext = await resolveResourceAiContext({
        maxChars: MAX_INPUT_CHARS,
        resourceId,
        toolId: "note-summarizer",
        user,
      });
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not load this resource for summarization.",
        },
        { status: 400 },
      );
    }
  } else if (uploadedDocumentId) {
    try {
      resourceContext = await resolveUploadedDocumentAiContext({
        maxChars: MAX_INPUT_CHARS,
        uploadedDocumentId,
        user,
      });
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not load this document for summarization.",
        },
        { status: 400 },
      );
    }
  }

  const input = resourceContext?.content ?? payload.data.input?.trim() ?? "";
  const access = await checkAiNoteSummarizerAccess({
    inputChars: input.length,
    user,
  });

  if (!access.allowed) {
    return NextResponse.json(
      { error: access.error ?? "Your plan cannot generate this summary." },
      { status: 403 },
    );
  }

  const groq = new Groq({
    apiKey: process.env.AI_NOTE_SUMMARIZER_GROQ_API_KEY,
  });
  const model = process.env.AI_NOTE_SUMMARIZER_GROQ_MODEL || "openai/gpt-oss-20b";
  const documentMode = Boolean(resourceContext) || Boolean(payload.data.documentMode);
  const schema = documentMode ? buildDocumentGroqSchema() : buildTextGroqSchema();
  const completion = await groq.chat.completions
    .create({
      model,
      temperature: 0.25,
      max_completion_tokens: documentMode ? 5200 : 3500,
      messages: [
        {
          role: "system",
          content:
            "You turn student study material into accurate revision output. Stay faithful to the supplied material. Do not invent details that are not supported by the source.",
        },
        {
          role: "user",
          content: documentMode
            ? [
                "Create a structured document study guide from this prepared resource.",
                "Prioritize student UX: a useful overview, section breakdown, key concepts, exam focus, and a revision checklist.",
                "Do not return the compact pasted-notes format.",
                `Source resource: ${resourceContext?.resource.title}. ${
                  resourceContext?.truncated
                    ? "The supplied content was shortened to fit this tool request."
                    : "Use the supplied resource content."
                }`,
                input,
              ].join("\n\n")
            : [
                "Summarize these notes for exam revision.",
                "Return a concise overview, clear key points, and practical next study actions.",
                "Notes:",
                input,
              ].join("\n\n"),
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "studora_ai_note_summary",
          strict: true,
          schema,
        },
      },
    })
    .catch((error) => {
      console.error("[Groq Note Summarizer Error]", error);
      return null;
    });

  if (!completion) {
    return NextResponse.json(
      { error: "Groq could not summarize these notes right now." },
      { status: 502 },
    );
  }

  const content = completion.choices[0]?.message.content;

  if (!content) {
    return NextResponse.json(
      { error: "Groq did not return summary content." },
      { status: 502 },
    );
  }

  const parsedContent = (() => {
    try {
      return JSON.parse(content);
    } catch {
      return null;
    }
  })();
  const generated = documentMode
    ? documentSummarySchema.safeParse(parsedContent)
    : textSummarySchema.safeParse(parsedContent);

  if (!generated.success) {
    console.error("[ai-note-summarizer] invalid generated summary", {
      documentMode,
      issues: generated.error.issues.map((issue) => ({
        message: issue.message,
        path: issue.path.join("."),
      })),
    });

    return NextResponse.json(
      { error: "Generated summary did not match the expected format." },
      { status: 502 },
    );
  }
  const normalizedSummary = normalizeGeneratedSummary(generated.data);
  const compact = getCompactSummary(normalizedSummary);
  const readingMinutes = normalizeReadingMinutes(normalizedSummary);

  const tool = await prisma.tool.findUnique({
    where: { key: ToolKey.AI_NOTE_SUMMARIZER },
    select: { id: true },
  });

  if (!tool) {
    return NextResponse.json(
      { error: "AI Note Summarizer tool is temporarily unavailable." },
      { status: 500 },
    );
  }

  const savedSession = await prisma.toolSession.create({
    data: {
      userId: user.id,
      toolId: tool.id,
      title: normalizedSummary.title,
      status: ToolSessionStatus.COMPLETED,
      isSaved: true,
      uploadedDocumentId: resourceContext?.document.id,
      input: {
        input,
        mode: resourceContext ? "resource" : documentMode ? "temporary-pdf" : "text",
        resource: resourceContext
          ? {
              fileName: resourceContext.resource.fileName,
              id: resourceContext.resource.id,
              pageCount: resourceContext.resource.pageCount,
              title: resourceContext.resource.title,
              truncated: resourceContext.truncated,
              type: resourceContext.resource.type,
            }
          : null,
      },
      output: {
        ...normalizedSummary,
        title: normalizedSummary.title,
        summary: compact.summary,
        keyPoints: compact.keyPoints,
        actionItems: compact.actionItems,
        model,
      },
      completedAt: new Date(),
      aiSummary: {
        create: {
          sourceTitle: normalizedSummary.title,
          summary: compact.summary,
          keyPoints: compact.keyPoints,
          actionItems: compact.actionItems,
          readingMinutes,
        },
      },
    },
    include: {
      aiSummary: true,
    },
  });

  return NextResponse.json(
    {
      sessionId: savedSession.id,
      ...normalizedSummary,
      readingMinutes,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}

export async function POST(request: Request) {
  try {
    return await handlePost(request);
  } catch (error) {
    console.error("AI note summarization failed", error);

    return NextResponse.json(
      { error: "Summary generation is temporarily unavailable. Try again." },
      { status: 500 },
    );
  }
}
