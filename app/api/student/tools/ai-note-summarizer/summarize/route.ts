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

export const runtime = "nodejs";

const MIN_INPUT_CHARS = 40;
const MAX_INPUT_CHARS = 10000;

const requestSchema = z.object({
  input: z.string().trim().min(MIN_INPUT_CHARS).max(MAX_INPUT_CHARS),
});

const summarySchema = z.object({
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(30).max(1800),
  keyPoints: z.array(z.string().trim().min(8).max(300)).min(3).max(8),
  actionItems: z.array(z.string().trim().min(8).max(220)).min(2).max(6),
  readingMinutes: z.number().int().min(1).max(60),
});

function buildGroqSchema() {
  return {
    type: "object",
    properties: {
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
    required: ["title", "summary", "keyPoints", "actionItems", "readingMinutes"],
    additionalProperties: false,
  };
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

  const { input } = payload.data;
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
  const completion = await groq.chat.completions
    .create({
      model,
      temperature: 0.25,
      max_completion_tokens: 3500,
      messages: [
        {
          role: "system",
          content:
            "You turn student notes into concise revision summaries. Stay faithful to the supplied notes. Do not invent details that are not supported by the notes.",
        },
        {
          role: "user",
          content: [
            "Summarize these notes for exam revision.",
            "Return clear key points and practical next study actions.",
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
          schema: buildGroqSchema(),
        },
      },
    })
    .catch(() => null);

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
  const generated = summarySchema.safeParse(parsedContent);

  if (!generated.success) {
    return NextResponse.json(
      { error: "Generated summary did not match the expected format." },
      { status: 502 },
    );
  }

  const tool = await prisma.tool.upsert({
    where: { key: ToolKey.AI_NOTE_SUMMARIZER },
    update: { isEnabled: true },
    create: {
      key: ToolKey.AI_NOTE_SUMMARIZER,
      name: "AI Note Summarizer",
      description: "Summarize pasted study notes into revision points.",
      tier: ToolTier.FREE,
    },
  });
  const savedSession = await prisma.toolSession.create({
    data: {
      userId: user.id,
      toolId: tool.id,
      title: generated.data.title,
      status: ToolSessionStatus.COMPLETED,
      isSaved: true,
      input: {
        mode: "text",
        input,
      },
      output: {
        title: generated.data.title,
        summary: generated.data.summary,
        keyPoints: generated.data.keyPoints,
        actionItems: generated.data.actionItems,
        model,
      },
      completedAt: new Date(),
      aiSummary: {
        create: {
          sourceTitle: generated.data.title,
          summary: generated.data.summary,
          keyPoints: generated.data.keyPoints,
          actionItems: generated.data.actionItems,
          readingMinutes: generated.data.readingMinutes,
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
      title: generated.data.title,
      summary: generated.data.summary,
      keyPoints: generated.data.keyPoints,
      actionItems: generated.data.actionItems,
      readingMinutes: generated.data.readingMinutes,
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
