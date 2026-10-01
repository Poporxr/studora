import { getSageModelRoute, logSageTiming } from "@/lib/sage-model-routing";
import { appendCompactSources, extractResearchSources } from "@/lib/sage-research-sources";
import { NextResponse } from "next/server";
import { z } from "zod";
import Groq from "groq-sdk";

import { ChatRole, Prisma, ToolSessionStatus } from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { STREAM_RESPONSE_HEADERS, streamGroqCompletion } from "@/lib/ai-text-stream";
import { requireCurrentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { retrieveResourceAiContext } from "@/lib/resource-ai-retrieval";
import { updateSageTitleFromUserMessage } from "@/lib/sage-chat-title";
import { buildModeUserInstruction, getModeSystemInstruction, SAGE_RESPONSE_MODES, SAGE_MARKDOWN_FORMAT_INSTRUCTION } from "@/lib/sage-response-modes";
import { checkSageAccess } from "@/lib/student-tool-access";

const SAGE_BRAND_INTRO = "You are Sage, Studora's personal AI study assistant.";
const SAGE_FOLLOW_UP_INSTRUCTION =
  "End your reply with a short, natural follow-up offer tailored to what was just discussed (e.g. offering to go deeper, generate practice questions, summarize, or clarify) -- keep it to one line.";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  mode: z.enum(SAGE_RESPONSE_MODES).default("standard"),
  message: z.string().trim().min(2).max(1000),
});

export async function POST(
  request: Request,
  props: { params: Promise<{ sessionId: string }> },
) {
  const startedAt = performance.now();
  const user = await requireCurrentUser();
  const { sessionId } = await props.params;

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:web-sage-message:${user.id}`,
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

  const mode = payload.data.mode;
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

  if (mode === "research") {
    systemPrompt = [SAGE_BRAND_INTRO, "Research current web information from the user question only. Do not use or request private document context.", SAGE_MARKDOWN_FORMAT_INSTRUCTION, getModeSystemInstruction(mode)].join(" ");
  } else if (isGeneral) {
    systemPrompt = [
      SAGE_BRAND_INTRO,
      "You are chatting generally with a student right now.",
      "Have a helpful, clear, and direct study conversation: explain concepts, break down complex topics, outline revision plans, and provide clear step-by-step guidance.",
      "You are the primary AI study assistant for Studora -- when asked to create a quiz, flashcards, a note summary, or analyze an assignment, generate it directly in your response using clean Markdown formatting.",
      "For quizzes: provide numbered questions followed by an answer key.",
      "For flashcards: format as clean front/back pairs.",
      "For summaries: use clear headings, bullet points, and key takeaways.",
      "Use readable Markdown with short headings and concise bullet points.",
      SAGE_MARKDOWN_FORMAT_INSTRUCTION,
      SAGE_FOLLOW_UP_INSTRUCTION,
      getModeSystemInstruction(mode),
    ].join(" ");
  } else {
    const retrieval = await retrieveResourceAiContext({
      maxChunks: 6,
      message: payload.data.message,
      uploadedDocumentId: session.toolSession.uploadedDocumentId!,
    }).catch((error) => {
      console.error("[web-sage-message] resource context retrieval failed", error);
      return null;
    });

    if (!retrieval) {
      return NextResponse.json(
        { error: "Sage couldn't load the prepared text for this resource. Try again in a moment." },
        { status: 400 },
      );
    }

    citations = retrieval.citations;
    userContextContent = [
      `Document Title: ${session.toolSession.title ?? "Study Material"}`,
      retrieval.contextText,
    ].join("\n\n");

    systemPrompt = [
      SAGE_BRAND_INTRO,
      "You are helping a student analyze and study a specific document.",
      "Keep answers centered on the provided text context.",
      "If asked to summarize, quiz, or explain, construct your answer using the document context.",
      "Use readable Markdown with clear headings and bullet points.",
      SAGE_MARKDOWN_FORMAT_INSTRUCTION,
      SAGE_FOLLOW_UP_INSTRUCTION,
      getModeSystemInstruction(mode),
    ].join(" ");
  }

  const groq = new Groq({ apiKey: process.env.SAGE_GROQ_API_KEY });
  const { model, maxCompletionTokens } = getSageModelRoute({ isDocument: !isGeneral, message: payload.data.message, mode });
  const userContent = buildModeUserInstruction({ isGeneral, message: payload.data.message, mode, wantsTable: /compare|table|differentiat|difference/i.test(payload.data.message) });
  const userMessage = await prisma.sageChatMessage.create({
    data: {
      content: payload.data.message,
      sageChatSessionId: session.id,
      role: ChatRole.USER,
    },
    select: { id: true },
  });
  const researchSources: ReturnType<typeof extractResearchSources> = [];
  const finalize = async (finalText: string) => {
    if (mode === "research") {
      citations = researchSources;
      finalText = appendCompactSources(finalText, researchSources.length ? researchSources : [{ title: "No verified web references were returned for this response." }]);
    }
    await updateSageTitleFromUserMessage({
      message: payload.data.message,
      title: session.toolSession.title,
      toolSessionId: session.toolSession.id,
      update: (toolSessionId, title) =>
        prisma.toolSession.update({ where: { id: toolSessionId }, data: { title } }),
    });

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
          output: { lastAnswer: finalText, model, mode },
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
  };

  const groqStream = await groq.chat.completions.create({
    model, stream: true, temperature: 0.25, max_completion_tokens: maxCompletionTokens,
    ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" as const } : {}),
    ...(mode === "research" ? { tools: [{ type: "browser_search" as const }], tool_choice: "required" as const } : {}),
    messages: [
      { role: "system", content: systemPrompt },
      ...(userContextContent ? [{ role: "user" as const, content: userContextContent }] : []),
      ...(mode === "research" ? [] : recentMessages.slice(-4)), { role: "user", content: userContent },
    ],
  }, { signal: request.signal }).catch(() => null);
  if (!groqStream) return NextResponse.json({ error: "Sage could not answer right now. Please try again." }, { status: 502 });


  logSageTiming({ phase: "web-stream-open", durationMs: performance.now() - startedAt, metadata: { mode, model } });
  async function* observedStream() {
    let firstText = true;
    for await (const chunk of groqStream!) {
      const delta = chunk.choices[0]?.delta;
      if (delta?.content && firstText) {
        firstText = false;
        logSageTiming({ phase: "web-first-text", durationMs: performance.now() - startedAt, metadata: { mode, model } });
      }
      if (mode === "research") {
        for (const source of extractResearchSources({ choices: [{ message: delta }] })) {
          if (!researchSources.some(existing => existing.url === source.url)) researchSources.push(source);
        }
      }
      yield chunk;
    }
  }
  const body = streamGroqCompletion({
    groqStream: observedStream(),
    fallbackText: () => "I'm here to help -- could you tell me a bit more about what you'd like to work on?",
    finalize,
  });

  return new Response(body, { headers: STREAM_RESPONSE_HEADERS });
}
