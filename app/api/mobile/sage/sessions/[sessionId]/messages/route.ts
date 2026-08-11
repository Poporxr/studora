import { NextResponse } from "next/server";
import { z } from "zod";

import { ChatRole, Prisma, ToolSessionStatus } from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import Groq from "groq-sdk";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { retrieveResourceAiContext } from "@/lib/resource-ai-retrieval";
import { updateSageTitleFromUserMessage } from "@/lib/sage-chat-title";
import { STREAM_RESPONSE_HEADERS, streamGroqCompletion } from "@/lib/ai-text-stream";
import { checkSageAccess } from "@/lib/student-tool-access";

const SAGE_BRAND_INTRO = "You are Sage, Studora's personal study assistant.";
const SAGE_FOLLOW_UP_INSTRUCTION =
  "End your reply with a short, natural follow-up offer tailored to what was just discussed (e.g. offering to go deeper, list related items, quiz them, or recap) -- vary the phrasing, keep it to one line, and never repeat the same offer twice in a row.";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  message: z.string().trim().min(2).max(1000),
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
  if (!isVagueFollowUp(message)) return message;

  const recentTopic = [...recentMessages]
    .reverse()
    .find((item) => item.content.trim().length > 30)?.content;

  if (!recentTopic) return message;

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

  if (message.toLowerCase().includes("exam")) {
    return [
      "Here is what to focus on first from the material:",
      "",
      ...previewPoints.map((point, index) => `${index + 1}. ${point}`),
    ].join("\n");
  }

  return [
    "Here are the most relevant points I found in the material:",
    "",
    ...previewPoints.map((point) => `- ${point}`),
  ].join("\n");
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

export async function POST(
  request: Request,
  props: { params: Promise<{ sessionId: string }> },
) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;

  const { sessionId } = await props.params;
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:mobile-sage-message:${user.id}`,
    limit: 40,
    message: "Too many Sage messages. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  if (!process.env.SAGE_GROQ_API_KEY) {
    return NextResponse.json({ error: "Sage is temporarily unavailable." }, { status: 500 });
  }

  const payload = requestSchema.safeParse(await request.json().catch(() => null));

  if (!payload.success) {
    return NextResponse.json({ error: "Enter a valid question." }, { status: 400 });
  }

  const session = await prisma.sageChatSession.findFirst({
    where: {
      id: sessionId,
      toolSession: { deletedAt: null, userId: user.id },
    },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        select: { content: true, role: true },
        take: 8,
      },
      toolSession: { select: { id: true, title: true, uploadedDocumentId: true } },
    },
  });

  if (!session) {
    return NextResponse.json({ error: "Sage session was not found." }, { status: 404 });
  }

  const access = await checkSageAccess({
    feature: session.toolSession.uploadedDocumentId ? "document" : "general",
    inputChars: payload.data.message.length,
    user,
  });
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: 429 });
  }

  const recentMessages = [...session.messages]
    .reverse()
    .map((message) => ({
      role: message.role === ChatRole.USER ? ("user" as const) : ("assistant" as const),
      content: message.content,
    }));

  const isGeneral = !session.toolSession.uploadedDocumentId;

  let systemPrompt: string;
  let userContextContent: string | null = null;
  let citations: unknown[] = [];
  let chunksForFallback: Array<{ sectionTitle: string | null; text: string }> = [];

  if (isGeneral) {
    systemPrompt = [
      SAGE_BRAND_INTRO,
      "You're chatting generally with a student right now -- no specific document is attached to this conversation.",
      "Have a normal, warm, helpful study conversation: explanations, clarification, study planning, examples, and gentle guidance.",
      "You are the only study tool here -- when asked for a quiz, flashcards, a summary, or assignment help, do it yourself directly in the conversation rather than suggesting a different tool or app.",
      "For a quiz: write clear numbered questions, then a separate answer key afterward.",
      "For flashcards: write a markdown list of front/back pairs (e.g. **Q:** ... / **A:** ...).",
      "If the student wants to discuss a specific document, tell them to open it and tap 'Ask Sage', or attach one from the composer's paperclip icon.",
      "Never return the user's question as the whole answer.",
      "Use readable markdown: short headings, bullets, and numbered steps.",
      "Use a markdown table only when the user explicitly asks for a table, comparison, differentiation, or differences.",
      "Keep answers clear, direct, conversational, and useful for students.",
      SAGE_FOLLOW_UP_INSTRUCTION,
    ].join(" ");
  } else {
    const retrievalMessage = buildRetrievalMessage(payload.data.message, recentMessages);
    const retrieval = await retrieveResourceAiContext({
      maxChunks: 6,
      message: retrievalMessage,
      uploadedDocumentId: session.toolSession.uploadedDocumentId!,
    }).catch((error) => {
      console.error("[mobile-sage-message] resource context retrieval failed", error);
      return null;
    });

    if (!retrieval) {
      return NextResponse.json(
        { error: "Sage couldn't load the prepared text for this resource. Try again in a moment." },
        { status: 400 },
      );
    }

    if (retrieval.chunks.length === 0) {
      return NextResponse.json(
        { error: "No prepared text chunks are available for this resource." },
        { status: 400 },
      );
    }

    citations = retrieval.citations;
    chunksForFallback = retrieval.chunks;
    userContextContent = [
      `PDF title: ${session.toolSession.title ?? "Prepared resource"}`,
      `Detected request intent: ${retrieval.intent}`,
      retrieval.document.warnings.length > 0
        ? `Extraction warnings: ${retrieval.document.warnings.join("; ")}`
        : null,
      retrieval.contextText,
    ].join("\n\n");

    systemPrompt = [
      SAGE_BRAND_INTRO,
      "You're helping with a PDF resource right now.",
      "You are allowed to have a normal helpful study conversation, including follow-up explanations, clarification, study planning, examples, and gentle guidance.",
      "Keep the conversation centered on the loaded PDF or uploaded material.",
      "You are the only study tool here -- when asked for a quiz, flashcards, a summary, or assignment help, do it yourself directly in the conversation rather than suggesting a different tool.",
      "For a quiz: write clear numbered questions from the material, then a separate answer key afterward.",
      "For flashcards: write a markdown list of front/back pairs (e.g. **Q:** ... / **A:** ...).",
      "For a summary: give a structured overview with headings and key points.",
      "For assignment help: read the assignment/rubric text the student gives you, then explain how the material addresses each requirement.",
      "Use the provided document outline, summaries, and source chunks as the main evidence for academic claims.",
      "Never return the user's question as the whole answer.",
      "Use readable markdown: short headings, bullets, and numbered steps.",
      "Use a markdown table only when the user explicitly asks for a table, comparison, differentiation, or differences.",
      "Keep answers clear, direct, conversational, and useful for students.",
      SAGE_FOLLOW_UP_INSTRUCTION,
    ].join(" ");
  }

  const groq = new Groq({ apiKey: process.env.SAGE_GROQ_API_KEY });
  const model = process.env.SAGE_GROQ_MODEL || "openai/gpt-oss-20b";
  const groqStream = await groq.chat.completions
    .create({
      model,
      stream: true,
      temperature: 0.25,
      max_completion_tokens: 1600,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: systemPrompt },
        ...(userContextContent ? [{ role: "user" as const, content: userContextContent }] : []),
        ...recentMessages.slice(-4),
        {
          role: "user",
          content: !isGeneral && wantsComparisonTable(payload.data.message)
            ? `${payload.data.message}\n\nIf the source chunks support this, answer with a markdown table with clear columns.`
            : `${payload.data.message}\n\nAnswer in concise paragraphs and bullets. Do not use a table unless it is explicitly necessary.`,
        },
      ],
    })
    .catch(() => null);

  const userMessage = await prisma.sageChatMessage.create({
    data: {
      content: payload.data.message,
      sageChatSessionId: session.id,
      role: ChatRole.USER,
    },
    select: { id: true },
  });
  await updateSageTitleFromUserMessage({
    message: payload.data.message,
    title: session.toolSession.title,
    toolSessionId: session.toolSession.id,
    update: (toolSessionId, title) =>
      prisma.toolSession.update({ where: { id: toolSessionId }, data: { title } }),
  });

  const body = streamGroqCompletion({
    groqStream,
    fallbackText: () =>
      isGeneral
        ? "I'm here to help -- could you tell me a bit more about what you're working on?"
        : buildFallbackAnswer(payload.data.message, chunksForFallback),
    finalize: async (finalText) => {
      const now = new Date();
      const assistantMessage = await prisma.sageChatMessage.create({
        data: {
          citations: citations as Prisma.InputJsonValue,
          content: finalText,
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
            output: { lastAnswer: finalText, model },
            status: ToolSessionStatus.COMPLETED,
          },
        }),
        prisma.sageChatSession.update({
          where: { id: session.id },
          data: { updatedAt: now },
        }),
      ]);

      return {
        assistantMessageId: assistantMessage.id,
        citations,
        text: finalText,
        userMessageId: userMessage.id,
      };
    },
  });

  return new Response(body, { headers: STREAM_RESPONSE_HEADERS });
}
