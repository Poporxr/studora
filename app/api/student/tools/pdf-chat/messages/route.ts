import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ChatRole,
  ToolSessionStatus,
} from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  message: z.string().trim().min(2).max(1000),
  sessionId: z.string().uuid(),
});

type RankedChunk = {
  chunkIndex: number;
  pageEnd: number | null;
  pageStart: number | null;
  score: number;
  text: string;
};

function getSearchTerms(message: string) {
  const stopWords = new Set([
    "about",
    "after",
    "again",
    "also",
    "from",
    "that",
    "this",
    "what",
    "when",
    "where",
    "which",
    "with",
  ]);

  return message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 2 && !stopWords.has(term))
    .slice(0, 16);
}

function scoreChunk(text: string, terms: string[]) {
  const normalized = text.toLowerCase();
  let score = 0;

  for (const term of terms) {
    let index = normalized.indexOf(term);

    while (index !== -1) {
      score += term.length > 5 ? 3 : 1;
      index = normalized.indexOf(term, index + term.length);
    }
  }

  return score;
}

function formatChunksForPrompt(chunks: RankedChunk[]) {
  return chunks
    .map((chunk, index) => {
      const page =
        chunk.pageStart && chunk.pageEnd
          ? `pages ${chunk.pageStart}-${chunk.pageEnd}`
          : chunk.pageStart
            ? `page ${chunk.pageStart}`
            : `chunk ${chunk.chunkIndex + 1}`;

      return `[Source ${index + 1}, ${page}]\n${chunk.text}`;
    })
    .join("\n\n---\n\n");
}

function buildFallbackAnswer(message: string, chunks: RankedChunk[]) {
  const previewPoints = chunks
    .flatMap((chunk) =>
      chunk.text
        .split(/[.\n]/)
        .map((sentence) => sentence.trim())
        .filter((sentence) => sentence.length > 45),
    )
    .slice(0, 5);

  if (message.toLowerCase().includes("exam")) {
    return [
      "Here is what to focus on first from the material:",
      "",
      ...previewPoints.map((point, index) => `${index + 1}. ${point}`),
      "",
      "For tomorrow, revise the definitions, compare the main techniques, and practice explaining why each concept matters.",
    ].join("\n");
  }

  return [
    "I could not generate a full AI response right now, but these are the most relevant points I found in the material:",
    "",
    ...previewPoints.map((point) => `- ${point}`),
  ].join("\n");
}

function normalizeAnswer(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function wantsComparisonTable(message: string) {
  const normalized = message.toLowerCase();

  return (
    normalized.includes("differentiate") ||
    normalized.includes("compare") ||
    normalized.includes("table") ||
    normalized.includes("difference between") ||
    normalized.includes("differences between")
  );
}

async function getRelevantChunks(uploadedDocumentId: string, message: string) {
  const chunks = await prisma.uploadedDocumentChunk.findMany({
    where: { uploadedDocumentId },
    orderBy: { chunkIndex: "asc" },
    select: {
      chunkIndex: true,
      pageEnd: true,
      pageStart: true,
      text: true,
    },
    take: 80,
  });

  const terms = getSearchTerms(message);
  const ranked = chunks
    .map((chunk) => ({
      ...chunk,
      score: terms.length > 0 ? scoreChunk(chunk.text, terms) : 0,
    }))
    .sort((first, second) => {
      if (second.score !== first.score) return second.score - first.score;
      return first.chunkIndex - second.chunkIndex;
    });

  const selected = ranked.some((chunk) => chunk.score > 0)
    ? ranked.filter((chunk) => chunk.score > 0).slice(0, 8)
    : ranked.slice(0, 6);

  return selected.sort((first, second) => first.chunkIndex - second.chunkIndex);
}

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:pdf-chat-message:${user.id}`,
    limit: 40,
    message: "Too many PDF chat messages. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  if (!process.env.PDF_CHAT_GROQ_API_KEY) {
    return NextResponse.json(
      { error: "PDF Chat is temporarily unavailable." },
      { status: 500 },
    );
  }

  const payload = requestSchema.safeParse(await request.json().catch(() => null));

  if (!payload.success) {
    return NextResponse.json(
      { error: "Enter a valid question for this PDF." },
      { status: 400 },
    );
  }

  const session = await prisma.pdfChatSession.findFirst({
    where: {
      id: payload.data.sessionId,
      toolSession: {
        deletedAt: null,
        userId: user.id,
      },
    },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        select: {
          content: true,
          role: true,
        },
        take: 8,
      },
      toolSession: {
        select: {
          id: true,
          title: true,
          uploadedDocumentId: true,
        },
      },
    },
  });

  if (!session?.toolSession.uploadedDocumentId) {
    return NextResponse.json(
      { error: "PDF chat session was not found." },
      { status: 404 },
    );
  }

  const relevantChunks = await getRelevantChunks(
    session.toolSession.uploadedDocumentId,
    payload.data.message,
  );

  if (relevantChunks.length === 0) {
    return NextResponse.json(
      { error: "No prepared text chunks are available for this PDF." },
      { status: 400 },
    );
  }

  const sourceContext = formatChunksForPrompt(relevantChunks);
  const recentMessages = [...session.messages]
    .reverse()
    .map((message) => ({
      role: message.role === ChatRole.USER ? ("user" as const) : ("assistant" as const),
      content: message.content,
    }));
  const groq = new Groq({ apiKey: process.env.PDF_CHAT_GROQ_API_KEY });
  const model = process.env.PDF_CHAT_GROQ_MODEL || "openai/gpt-oss-20b";
  const completion = await groq.chat.completions
    .create({
      model,
      temperature: 0.25,
      max_completion_tokens: 1600,
      messages: [
        {
          role: "system",
          content:
            [
              "You are Studora's study assistant for a PDF resource.",
              "Use the provided source chunks as the main evidence.",
              "You may add general study strategy, exam prioritization, and explanation scaffolding when it helps the student, but clearly keep the academic facts grounded in the source chunks.",
              "Never return the user's question as the whole answer.",
              "If the chunks do not contain enough academic detail, say what is missing and still help the student decide what to revise from the available material.",
              "Use readable markdown: short headings, bullets, and numbered steps.",
              "Do not use a table for normal summaries, overviews, definitions, explanations, or lists of key points.",
              "Use a markdown table only when the user explicitly asks for a table, comparison, differentiation, or differences.",
              "Do not copy the format of previous assistant answers unless the current user request asks for that format.",
              "For exam-preparation questions, prioritize likely examinable concepts, definitions, contrasts, formulas, and a practical revision order.",
              "Keep answers clear, direct, and useful for students.",
            ].join(" "),
        },
        {
          role: "user",
          content: [
            `PDF title: ${session.toolSession.title ?? "Prepared resource"}`,
            "Relevant source chunks:",
            sourceContext,
          ].join("\n\n"),
        },
        ...recentMessages.slice(-4),
        {
          role: "user",
          content: wantsComparisonTable(payload.data.message)
            ? `${payload.data.message}\n\nIf the source chunks support this, answer with a markdown table with clear columns.`
            : `${payload.data.message}\n\nAnswer in concise paragraphs and bullets. Do not use a table unless it is explicitly necessary.`,
        },
      ],
    })
    .catch(() => null);

  let answer = completion?.choices[0]?.message.content?.trim();

  if (!answer) {
    answer = buildFallbackAnswer(payload.data.message, relevantChunks);
  }

  if (normalizeAnswer(answer) === normalizeAnswer(payload.data.message)) {
    answer = [
      "I could not find enough supported detail in the prepared chunks to answer that properly.",
      "",
      "Try asking with a little more context, or open a section of the resource that mentions the topic directly.",
    ].join("\n");
  }

  const [userMessage, assistantMessage] = await prisma.$transaction([
    prisma.pdfChatMessage.create({
      data: {
        content: payload.data.message,
        pdfChatSessionId: session.id,
        role: ChatRole.USER,
      },
    }),
    prisma.pdfChatMessage.create({
      data: {
        citations: relevantChunks.map((chunk) => ({
          chunkIndex: chunk.chunkIndex,
          pageEnd: chunk.pageEnd,
          pageStart: chunk.pageStart,
        })),
        content: answer,
        pdfChatSessionId: session.id,
        role: ChatRole.ASSISTANT,
      },
    }),
    prisma.toolSession.update({
      where: { id: session.toolSession.id },
      data: {
        completedAt: new Date(),
        output: {
          lastAnswer: answer,
          model,
        },
        status: ToolSessionStatus.COMPLETED,
      },
    }),
    prisma.pdfChatSession.update({
      where: { id: session.id },
      data: { updatedAt: new Date() },
    }),
  ]);

  return NextResponse.json(
    {
      assistantMessage: {
        id: assistantMessage.id,
        role: "ai",
        text: assistantMessage.content,
      },
      citations: relevantChunks.map((chunk) => ({
        chunkIndex: chunk.chunkIndex,
        pageEnd: chunk.pageEnd,
        pageStart: chunk.pageStart,
      })),
      userMessage: {
        id: userMessage.id,
        role: "user",
        text: userMessage.content,
      },
    },
    {
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
