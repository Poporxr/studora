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
import { retrieveResourceAiContext } from "@/lib/resource-ai-retrieval";
import { getSageModelRoute, logSageTiming } from "@/lib/sage-model-routing";
import { STREAM_RESPONSE_HEADERS, streamGroqCompletion } from "@/lib/ai-text-stream";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  message: z.string().trim().min(2).max(1000),
  sessionId: z.string().uuid(),
});

function isVagueFollowUp(message: string) {
  const normalized = message.toLowerCase().trim();

  return (
    normalized === "elaborate more" ||
    normalized === "explain more" ||
    normalized === "more" ||
    normalized === "continue" ||
    normalized === "go on" ||
    normalized.includes("broader way") ||
    normalized.includes("explain further") ||
    normalized.includes("break it down")
  );
}

function buildRetrievalMessage(
  message: string,
  recentMessages: Array<{ content: string; role: "assistant" | "user" }>,
) {
  if (!isVagueFollowUp(message)) {
    return message;
  }

  const recentTopic = [...recentMessages]
    .reverse()
    .find((item) => item.content.trim().length > 30)?.content;

  if (!recentTopic) {
    return message;
  }

  return `${message}\n\nPrevious chat context to continue from:\n${recentTopic.slice(0, 900)}`;
}

function buildFallbackAnswer(
  message: string,
  chunks: Array<{ sectionTitle: string | null; text: string }>,
) {
  const previewPoints = chunks
    .flatMap((chunk) =>
      chunk.text
        .split(/[.\n]/)
        .map((sentence) => sentence.trim())
        .filter((sentence) => sentence.length > 45),
    )
    .slice(0, 5);
  const sectionTitle = chunks.find((chunk) => chunk.sectionTitle)?.sectionTitle;

  if (message.toLowerCase().includes("exam")) {
    return [
      "Here is what to focus on first from the material:",
      "",
      ...previewPoints.map((point, index) => `${index + 1}. ${point}`),
      "",
      "For tomorrow, revise the definitions, compare the main techniques, and practice explaining why each concept matters.",
    ].join("\n");
  }

  if (isVagueFollowUp(message)) {
    return [
      sectionTitle ? `Here is a broader explanation around **${sectionTitle}**:` : "Here is a broader explanation based on the material:",
      "",
      "The material is introducing related ideas that should be understood together, not memorized as isolated lines. Focus on what each concept means, why it matters, and how it connects to the surrounding topic.",
      "",
      ...previewPoints.map((point) => `- ${point}`),
      "",
      "A good way to study this is to turn each point into: definition, purpose, example, and likely exam wording.",
    ].join("\n");
  }

  return [
    "Here are the most relevant points I found in the material:",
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

export async function POST(request: Request) {
  const requestStartedAt = performance.now();
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:sage-message:${user.id}`,
    limit: 40,
    message: "Too many Sage messages. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  if (!process.env.SAGE_GROQ_API_KEY) {
    return NextResponse.json(
      { error: "Sage is temporarily unavailable." },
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

  const session = await prisma.sageChatSession.findFirst({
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
      { error: "Sage session was not found." },
      { status: 404 },
    );
  }

  const recentMessages = [...session.messages]
    .reverse()
    .map((message) => ({
      role: message.role === ChatRole.USER ? ("user" as const) : ("assistant" as const),
      content: message.content,
  }));
  const retrievalMessage = buildRetrievalMessage(payload.data.message, recentMessages);

  const retrievalStartedAt = performance.now();
  const retrieval = await retrieveResourceAiContext({
    maxChunks: 6,
    message: retrievalMessage,
    uploadedDocumentId: session.toolSession.uploadedDocumentId,
  });
  logSageTiming({
    durationMs: performance.now() - retrievalStartedAt,
    metadata: {
      route: "web-resource",
      sessionId: session.id,
      userId: user.id,
    },
    phase: "resource-retrieval",
  });

  if (retrieval.chunks.length === 0) {
    return NextResponse.json(
      { error: "No prepared text chunks are available for this PDF." },
      { status: 400 },
    );
  }

  const groq = new Groq({ apiKey: process.env.SAGE_GROQ_API_KEY });
  const { maxCompletionTokens, model } = getSageModelRoute({
    isDocument: true,
    message: payload.data.message,
    mode: "standard",
  });
  const groqStartedAt = performance.now();
  const groqStream = await groq.chat.completions
    .create({
      model,
      stream: true,
      temperature: 0.25,
      max_completion_tokens: maxCompletionTokens,
      // This is a reasoning model; it otherwise burns a hidden chain-of-thought
      // pass before emitting any delta.content, so the stream shows nothing and
      // then dumps the whole answer at once. Chat over supplied context doesn't
      // need that pass.
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content:
            [
              "You are Sage, Studora's study assistant for a PDF resource.",
              "You are allowed to have a normal helpful study conversation, including follow-up explanations, clarification, study planning, examples, and gentle guidance.",
              "Keep the conversation centered on the loaded PDF or uploaded material.",
              "You are the only study tool here -- when a student asks for a quiz, flashcards, a summary, or help analyzing an assignment against this material, do it yourself directly in the conversation rather than suggesting a different tool.",
              "For a quiz: write clear numbered questions from the material, then a separate answer key afterward so the student can try before checking.",
              "For flashcards: write a markdown list of front/back pairs (e.g. **Q:** ... / **A:** ...) covering the key terms or concepts asked about.",
              "For a summary: give a structured overview with headings and key points, scaled to how much the student asked for (quick recap vs full breakdown).",
              "For assignment help: read the assignment/rubric text the student gives you, then explain what it's asking for and how the loaded material addresses each requirement.",
              "Use the provided document outline, summaries, and source chunks as the main evidence for academic claims.",
              "You may add general background knowledge, analogies, study strategy, exam prioritization, and explanation scaffolding when it helps the student, but clearly separate it from what the PDF specifically says.",
              "Never return the user's question as the whole answer.",
              "If the chunks do not contain enough academic detail, do not refuse immediately. Explain what the material supports, say what is missing if needed, and help the student continue productively.",
              "For vague follow-ups like 'elaborate more', continue from the recent conversation and expand the same topic using the material.",
              "When possible, cite the page, chapter, or section used.",
              "Use readable markdown: short headings, bullets, and numbered steps.",
              "Do not use a table for normal summaries, overviews, definitions, explanations, or lists of key points.",
              "Use a markdown table only when the user explicitly asks for a table, comparison, differentiation, or differences.",
              "Do not copy the format of previous assistant answers unless the current user request asks for that format.",
              "For exam-preparation questions, prioritize likely examinable concepts, definitions, contrasts, formulas, and a practical revision order.",
              "Keep answers clear, direct, conversational, and useful for students.",
            ].join(" "),
        },
        {
          role: "user",
          content: [
            `PDF title: ${session.toolSession.title ?? "Prepared resource"}`,
            `Detected request intent: ${retrieval.intent}`,
            retrieval.document.warnings.length > 0
              ? `Extraction warnings: ${retrieval.document.warnings.join("; ")}`
              : null,
            retrieval.contextText,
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
    .catch((error) => {
      console.error("[web-sage-message] groq stream create failed", error);
      return null;
    });
  logSageTiming({
    durationMs: performance.now() - groqStartedAt,
    metadata: {
      maxCompletionTokens,
      model,
      route: "web-resource",
      sessionId: session.id,
      userId: user.id,
    },
    phase: "groq-stream-create",
  });

  const citations = retrieval.citations;

  const userMessage = await prisma.sageChatMessage.create({
    data: {
      content: payload.data.message,
      sageChatSessionId: session.id,
      role: ChatRole.USER,
    },
    select: {
      content: true,
      id: true,
    },
  });

  const body = streamGroqCompletion({
    groqStream,
    fallbackText: () => buildFallbackAnswer(payload.data.message, retrieval.chunks),
    finalize: async (finalText) => {
      const finalizeStartedAt = performance.now();
      let answer = finalText;

      if (normalizeAnswer(answer) === normalizeAnswer(payload.data.message)) {
        answer = [
          "I could not find enough supported detail in the prepared chunks to answer that properly.",
          "",
          "Try asking with a little more context, or open a section of the resource that mentions the topic directly.",
        ].join("\n");
      }

      const now = new Date();
      const assistantMessage = await prisma.sageChatMessage.create({
        data: {
          citations,
          content: answer,
          sageChatSessionId: session.id,
          role: ChatRole.ASSISTANT,
        },
        select: { id: true },
      });

      await Promise.all([
        prisma.toolSession.update({
          where: { id: session.toolSession.id },
          data: {
            completedAt: now,
            output: {
              lastAnswer: answer,
              model,
            },
            status: ToolSessionStatus.COMPLETED,
          },
        }),
        prisma.sageChatSession.update({
          where: { id: session.id },
          data: { updatedAt: now },
        }),
      ]);
      logSageTiming({
        durationMs: performance.now() - finalizeStartedAt,
        metadata: {
          answerChars: answer.length,
          route: "web-resource",
          sessionId: session.id,
          totalMs: Math.round(performance.now() - requestStartedAt),
          userId: user.id,
        },
        phase: "finalize",
      });

      return {
        assistantMessageId: assistantMessage.id,
        citations,
        text: answer,
        userMessageId: userMessage.id,
      };
    },
  });

  return new Response(body, { headers: STREAM_RESPONSE_HEADERS });
}
