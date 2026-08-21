import { NextResponse } from "next/server";
import { z } from "zod";

import { ChatRole, Prisma, ToolSessionStatus } from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import Groq from "groq-sdk";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { retrieveResourceAiContext } from "@/lib/resource-ai-retrieval";
import { updateSageTitleFromUserMessage } from "@/lib/sage-chat-title";
import { STREAM_RESPONSE_HEADERS, streamDoneCompletion, streamGroqCompletion } from "@/lib/ai-text-stream";
import { getSageModelRoute, logSageTiming } from "@/lib/sage-model-routing";
import {
  buildModeFallbackAnswer,
  buildModeUserInstruction,
  getModeSystemInstruction,
  SAGE_MARKDOWN_FORMAT_INSTRUCTION,
  SAGE_RESPONSE_MODES,
  type SageResponseMode,
} from "@/lib/sage-response-modes";
import { checkSageAccess } from "@/lib/student-tool-access";
import { deleteSageSessionWithoutAnswer } from "@/lib/sage-session-cleanup";

const SAGE_BRAND_INTRO = "You are Sage, Studora's personal study assistant.";
const SAGE_FOLLOW_UP_INSTRUCTION =
  "End your reply with a short, natural follow-up offer tailored to what was just discussed (e.g. offering to go deeper, list related items, quiz them, or recap) -- vary the phrasing, keep it to one line, and never repeat the same offer twice in a row.";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  message: z.string().trim().min(2).max(1000),
  mode: z.enum(SAGE_RESPONSE_MODES).optional().default("standard"),
});

type ResearchSource = {
  title: string;
  url?: string;
};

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

function getHostname(url?: string) {
  if (!url) return "Reference unavailable";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function extractResearchSources(response: unknown): ResearchSource[] {
  if (!response || typeof response !== "object") return [];
  const choices = (response as { choices?: unknown }).choices;
  if (!Array.isArray(choices)) return [];
  const message = choices[0] && typeof choices[0] === "object" ? (choices[0] as { message?: unknown }).message : null;
  if (!message || typeof message !== "object") return [];
  const tools = (message as { executed_tools?: unknown }).executed_tools;
  if (!Array.isArray(tools)) return [];

  const sources: ResearchSource[] = [];
  const seen = new Set<string>();

  for (const tool of tools) {
    if (!tool || typeof tool !== "object") continue;
    const searchResults = (tool as { search_results?: unknown }).search_results;
    const results = searchResults && typeof searchResults === "object" ? (searchResults as { results?: unknown }).results : null;
    if (!Array.isArray(results)) continue;

    for (const result of results) {
      if (!result || typeof result !== "object") continue;
      const title = (result as { title?: unknown }).title;
      const url = (result as { url?: unknown }).url;
      if (typeof title !== "string" || typeof url !== "string" || seen.has(url)) continue;
      seen.add(url);
      sources.push({ title, url });
      if (sources.length >= 5) return sources;
    }
  }

  return sources;
}

function extractMarkdownSources(text: string): ResearchSource[] {
  const sources: ResearchSource[] = [];
  const seen = new Set<string>();
  const linkPattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;

  for (const match of text.matchAll(linkPattern)) {
    const title = match[1]?.trim();
    const url = match[2]?.trim();
    if (!title || !url || seen.has(url)) continue;
    seen.add(url);
    sources.push({ title, url });
    if (sources.length >= 5) break;
  }

  return sources;
}

function normalizeResearchMarkdown(text: string) {
  let normalized = text
    .replace(/^(\s*#{1,6})\s*Short\s*answer\b/gim, "$1 Short answer")
    .replace(/^(\s*#{1,6})\s*Shortanswer\b/gim, "$1 Short answer")
    .replace(/^(\s*#{1,6})\s*Keypoints\b/gim, "$1 Key points")
    .replace(/^(\s*#{1,6})\s*Workedexample\b/gim, "$1 Worked example")
    .replace(/^(\s*#{1,6})\s*Commonmistakes\b/gim, "$1 Common mistakes")
    .replace(/^(\s*#{1,6})\s*Nextsteps\b/gim, "$1 Next steps");

  normalized = normalized.replace(
    /(^|\n)(##\s+Short answer)\s*[:\-]\s*(\S[^\n]*)/i,
    (_match, prefix: string, heading: string, answer: string) => `${prefix}${heading}\n\n**Bottom line:** ${answer.trim()}`,
  );

  normalized = normalized.replace(
    /(^|\n)(##\s+Short answer)\s*\n+([A-Za-z][A-Za-z\s]{2,32}):\s*([^\n]+)/i,
    (_match, prefix: string, heading: string, label: string, answer: string) =>
      `${prefix}${heading}\n\n**${label.trim()}:** ${answer.trim()}`,
  );

  normalized = normalized.replace(
    /(^|\n)(##\s+Short answer)\s*\n+(?!\*\*|[-*+]\s|\d+[.)]\s|##\s+)([\s\S]*?)(?=\n##\s+|$)/i,
    (_match, prefix: string, heading: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed || trimmed.startsWith("**")) return `${prefix}${heading}\n\n${trimmed}`;
      return `${prefix}${heading}\n\n**Bottom line:** ${trimmed}`;
    },
  );

  return normalized;
}

function appendCompactSources(text: string, sources: ResearchSource[]) {
  const normalizedText = normalizeResearchMarkdown(text)
    .replace(/(^|\n)##\s+Sources[\s\S]*?(?=\n##\s+|\s*$)/i, "")
    .replace(/(^|\n)##\s+References[\s\S]*?(?=\n##\s+|\s*$)/i, "")
    .trim();

  if (sources.length === 0) return normalizedText;
  const referenceLines = [
    "",
    "## References",
    "",
    ...sources.map((source) =>
      source.url
        ? `- [${source.title}](${source.url}) - ${getHostname(source.url)}`
        : `- ${source.title} - ${getHostname(source.url)}`,
    ),
  ];

  if (/(^|\n)##\s+Confidence/i.test(normalizedText)) {
    return normalizedText.replace(/(\n##\s+Confidence)/i, `${referenceLines.join("\n")}\n$1`);
  }

  return [
    normalizedText,
    ...referenceLines,
    "",
    "## Confidence",
    "",
    `Based on ${sources.length} web source${sources.length === 1 ? "" : "s"}. Updated just now.`,
  ].join("\n");
}

export async function POST(
  request: Request,
  props: { params: Promise<{ sessionId: string }> },
) {
  const requestStartedAt = performance.now();
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;

  const { sessionId } = await props.params;
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:mobile-sage-message:${user.id}`,
    limit: 40,
    message: "Too many Sage messages. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) {
    await deleteSageSessionWithoutAnswer(sessionId, user.id);
    return limited;
  }

  if (!process.env.SAGE_GROQ_API_KEY) {
    await deleteSageSessionWithoutAnswer(sessionId, user.id);
    return NextResponse.json({ error: "Sage is temporarily unavailable." }, { status: 500 });
  }

  const payload = requestSchema.safeParse(await request.json().catch(() => null));

  if (!payload.success) {
    await deleteSageSessionWithoutAnswer(sessionId, user.id);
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
    await deleteSageSessionWithoutAnswer(session.id, user.id);
    return NextResponse.json({ error: access.error }, { status: 429 });
  }

  const recentMessages = [...session.messages]
    .reverse()
    .map((message) => ({
      role: message.role === ChatRole.USER ? ("user" as const) : ("assistant" as const),
      content: message.content,
    }));

  const isGeneral = !session.toolSession.uploadedDocumentId;
  const mode = payload.data.mode as SageResponseMode;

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
      SAGE_MARKDOWN_FORMAT_INSTRUCTION,
      "Use a markdown table only when the user explicitly asks for a table, comparison, differentiation, or differences.",
      "Keep answers clear, direct, conversational, and useful for students.",
      getModeSystemInstruction(mode),
      SAGE_FOLLOW_UP_INSTRUCTION,
    ].join(" ");
  } else if (mode === "research") {
    systemPrompt = [
      SAGE_BRAND_INTRO,
      "You're researching current web information for a student.",
      "Important privacy rule: do not use or request hidden PDF/resource text in this mode. Answer from the user's prompt and web sources only.",
      "If the student asks to compare web sources with the loaded PDF, explain that Research Mode is currently web-only and they can switch off Research Mode for document-grounded answers.",
      SAGE_MARKDOWN_FORMAT_INSTRUCTION,
      getModeSystemInstruction(mode),
      SAGE_FOLLOW_UP_INSTRUCTION,
    ].join(" ");
  } else {
    const retrievalMessage = buildRetrievalMessage(payload.data.message, recentMessages);
    const retrievalStartedAt = performance.now();
    const retrieval = await retrieveResourceAiContext({
      maxChunks: 6,
      message: retrievalMessage,
      uploadedDocumentId: session.toolSession.uploadedDocumentId!,
    }).catch((error) => {
      console.error("[mobile-sage-message] resource context retrieval failed", error);
      return null;
    });
    logSageTiming({
      durationMs: performance.now() - retrievalStartedAt,
      metadata: {
        mode,
        route: "mobile-session",
        sessionId,
        userId: user.id,
      },
      phase: "resource-retrieval",
    });

    if (!retrieval) {
      await deleteSageSessionWithoutAnswer(session.id, user.id);
      return NextResponse.json(
        { error: "Sage couldn't load the prepared text for this resource. Try again in a moment." },
        { status: 400 },
      );
    }

    if (retrieval.chunks.length === 0) {
      await deleteSageSessionWithoutAnswer(session.id, user.id);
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
      SAGE_MARKDOWN_FORMAT_INSTRUCTION,
      "Use a markdown table only when the user explicitly asks for a table, comparison, differentiation, or differences.",
      "Keep answers clear, direct, conversational, and useful for students.",
      getModeSystemInstruction(mode),
      SAGE_FOLLOW_UP_INSTRUCTION,
    ].join(" ");
  }

  const groq = new Groq({ apiKey: process.env.SAGE_GROQ_API_KEY });
  const { maxCompletionTokens, model } = getSageModelRoute({
    isDocument: !isGeneral,
    message: payload.data.message,
    mode,
  });
  const userContent = buildModeUserInstruction({
    isGeneral,
    message: payload.data.message,
    mode,
    wantsTable: wantsComparisonTable(payload.data.message),
  });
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

  if (mode === "research") {
    const researchStartedAt = performance.now();
    const researchResponse = await groq.chat.completions
      .create({
        model,
        temperature: 0.2,
        max_completion_tokens: maxCompletionTokens,
        search_settings: { country: "nigeria" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
      })
      .catch((error) => {
        console.error("[mobile-sage-message] research completion failed", error);
        return null;
      });
    logSageTiming({
      durationMs: performance.now() - researchStartedAt,
      metadata: {
        maxCompletionTokens,
        model,
        route: "mobile-session",
        sessionId,
        userId: user.id,
      },
      phase: "research-completion",
    });

    const content = researchResponse?.choices[0]?.message.content?.trim();
    const extractedSources = extractResearchSources(researchResponse);
    const sources =
      extractedSources.length > 0
        ? extractedSources
        : content
          ? extractMarkdownSources(content)
          : [];
    const references =
      sources.length > 0
        ? sources
        : [{ title: "No verified web references were returned for this research response." }];
    const finalText = content
      ? appendCompactSources(content, references)
      : buildModeFallbackAnswer(mode, "Sage could not complete research right now.");
    const now = new Date();
    const assistantMessage = await prisma.sageChatMessage.create({
      data: {
        citations: references as Prisma.InputJsonValue,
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

    return new Response(
      streamDoneCompletion({
        assistantMessageId: assistantMessage.id,
        citations: references,
        text: finalText,
        userMessageId: userMessage.id,
      }),
      { headers: STREAM_RESPONSE_HEADERS },
    );
  }

  const groqStartedAt = performance.now();
  const groqStream = await groq.chat.completions
    .create({
      model,
      stream: true,
      temperature: 0.25,
      max_completion_tokens: maxCompletionTokens,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: systemPrompt },
        ...(userContextContent ? [{ role: "user" as const, content: userContextContent }] : []),
        ...recentMessages.slice(-4),
        { role: "user", content: userContent },
      ],
    })
    .catch((error) => {
      console.error("[mobile-sage-message] groq stream create failed", error);
      return null;
    });
  logSageTiming({
    durationMs: performance.now() - groqStartedAt,
    metadata: {
      maxCompletionTokens,
      model,
      route: "mobile-session",
      sessionId,
      userId: user.id,
    },
    phase: "groq-stream-create",
  });

  const body = streamGroqCompletion({
    groqStream,
    fallbackText: () =>
      isGeneral
        ? buildModeFallbackAnswer(mode, "I'm here to help -- could you tell me a bit more about what you're working on?")
        : buildModeFallbackAnswer(mode, buildFallbackAnswer(payload.data.message, chunksForFallback)),
    finalize: async (finalText) => {
      try {
        const finalizeStartedAt = performance.now();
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
        logSageTiming({
          durationMs: performance.now() - finalizeStartedAt,
          metadata: {
            answerChars: finalText.length,
            route: "mobile-session",
            sessionId,
            totalMs: Math.round(performance.now() - requestStartedAt),
            userId: user.id,
          },
          phase: "finalize",
        });

        return {
          assistantMessageId: assistantMessage.id,
          citations,
          text: finalText,
          userMessageId: userMessage.id,
        };
      } catch (error) {
        await deleteSageSessionWithoutAnswer(session.id, user.id);
        throw error;
      }
    },
  });

  return new Response(body, { headers: STREAM_RESPONSE_HEADERS });
}
