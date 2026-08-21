import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { checkSageAccess } from "@/lib/student-tool-access";
import { persistTemporarySageTurn } from "@/lib/sage-temporary-sessions";
import { deleteSageSessionWithoutAnswer } from "@/lib/sage-session-cleanup";
import { getTemporaryPdfContext, selectTemporaryPdfContext } from "@/lib/temporary-pdf-cache";
import { STREAM_RESPONSE_HEADERS, streamGroqCompletion } from "@/lib/ai-text-stream";
import { getSageModelRoute, logSageTiming } from "@/lib/sage-model-routing";
import {
  buildModeFallbackAnswer,
  buildModeUserInstruction,
  getModeSystemInstruction,
  SAGE_MARKDOWN_FORMAT_INSTRUCTION,
  SAGE_RESPONSE_MODES,
  type SageResponseMode,
} from "@/lib/sage-response-modes";

const SAGE_FOLLOW_UP_INSTRUCTION =
  "End your reply with a short, natural follow-up offer tailored to what was just discussed (e.g. offering to go deeper, list related items, quiz them, or recap) -- vary the phrasing, keep it to one line, and never repeat the same offer twice in a row.";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_CONTEXT_CHARS = 12000;

const requestSchema = z.object({
  fileName: z.string().trim().max(180).optional(),
  message: z.string().trim().min(2).max(1000),
  mode: z.enum(SAGE_RESPONSE_MODES).optional().default("standard"),
  persistedSessionId: z.string().uuid().optional(),
  recentMessages: z
    .array(
      z.object({
        role: z.enum(["ai", "user"]),
        text: z.string().trim().min(1).max(2000),
      }),
    )
    .max(6)
    .optional(),
  sessionId: z.string().trim().min(1),
});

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

/** Chat about an ad-hoc uploaded PDF (no persisted session/history) --
 * mirrors the website's /api/student/tools/sage/temporary-messages route. */
export async function POST(request: Request) {
  const requestStartedAt = performance.now();
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;

  const payload = requestSchema.safeParse(await request.json().catch(() => null));

  if (!payload.success) {
    return NextResponse.json({ error: "Enter a valid question." }, { status: 400 });
  }

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:mobile-sage-temporary-message:${user.id}`,
    limit: 30,
    message: "Too many Sage messages. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) {
    if (payload.data.persistedSessionId) await deleteSageSessionWithoutAnswer(payload.data.persistedSessionId, user.id);
    return limited;
  }

  if (!process.env.SAGE_GROQ_API_KEY) {
    if (payload.data.persistedSessionId) await deleteSageSessionWithoutAnswer(payload.data.persistedSessionId, user.id);
    return NextResponse.json({ error: "Sage is temporarily unavailable." }, { status: 500 });
  }

  const access = await checkSageAccess({
    feature: "document",
    inputChars: payload.data.message.length,
    user,
  });
  if (!access.allowed) {
    if (payload.data.persistedSessionId) await deleteSageSessionWithoutAnswer(payload.data.persistedSessionId, user.id);
    return NextResponse.json({ error: access.error }, { status: 429 });
  }

  const mode = payload.data.mode as SageResponseMode;

  if (mode === "research") {
    if (payload.data.persistedSessionId) await deleteSageSessionWithoutAnswer(payload.data.persistedSessionId, user.id);
    return NextResponse.json(
      { error: "Research Mode is web-only for now. Switch it off to study this uploaded PDF." },
      { status: 400 },
    );
  }

  const contextStartedAt = performance.now();
  const tempContext = await getTemporaryPdfContext(payload.data.sessionId);
  const context =
    tempContext && Array.isArray(tempContext.chunks)
      ? selectTemporaryPdfContext({
          chunks: tempContext.chunks,
          maxChars: MAX_CONTEXT_CHARS,
          message: payload.data.message,
        })
      : "";
  logSageTiming({
    durationMs: performance.now() - contextStartedAt,
    metadata: {
      contextChars: context.length,
      route: "mobile-temporary",
      userId: user.id,
    },
    phase: "temporary-context",
  });

  if (context.length === 0) {
    if (payload.data.persistedSessionId) await deleteSageSessionWithoutAnswer(payload.data.persistedSessionId, user.id);
    return NextResponse.json(
      {
        error:
          "This PDF doesn't have enough readable text to answer from. Try a different page or document.",
      },
      { status: 400 },
    );
  }

  const groq = new Groq({ apiKey: process.env.SAGE_GROQ_API_KEY });
  const { maxCompletionTokens, model } = getSageModelRoute({
    isDocument: true,
    message: payload.data.message,
    mode,
  });
  const recentMessages = (payload.data.recentMessages ?? []).map((message) => ({
    content: message.text,
    role: message.role === "user" ? ("user" as const) : ("assistant" as const),
  }));
  const groqStartedAt = performance.now();
  const groqStream = await groq.chat.completions
    .create({
      model,
      stream: true,
      temperature: 0.25,
      max_completion_tokens: maxCompletionTokens,
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content: [
            "You are Sage, Studora's personal study assistant, helping with a temporary uploaded PDF.",
            "Keep answers centered on the supplied PDF context.",
            "You may explain, simplify, give examples, and help with study planning when it helps the student.",
            "You are the only study tool here -- when asked for a quiz, flashcards, a summary, or assignment help, do it yourself directly in the conversation rather than suggesting a different tool.",
            "For a quiz: write clear numbered questions from the material, then a separate answer key afterward.",
            "For flashcards: write a markdown list of front/back pairs (e.g. **Q:** ... / **A:** ...).",
            "For a summary: give a structured overview with headings and key points.",
            "Never answer by repeating only the user's question.",
            "Use readable markdown with short headings, bullets, and numbered steps.",
            SAGE_MARKDOWN_FORMAT_INSTRUCTION,
            "Do not use a table unless the user asks for comparison, differentiation, differences, or a table.",
            getModeSystemInstruction(mode),
            SAGE_FOLLOW_UP_INSTRUCTION,
          ].join(" "),
        },
        {
          role: "user",
          content: [
            `PDF file: ${payload.data.fileName ?? "Uploaded document"}`,
            "Readable PDF context:",
            context,
          ].join("\n\n"),
        },
        ...recentMessages.slice(-4),
        {
          role: "user",
          content: buildModeUserInstruction({
            isGeneral: false,
            message: payload.data.message,
            mode,
            wantsTable: wantsComparisonTable(payload.data.message),
          }),
        },
      ],
    })
    .catch((error) => {
      console.error("[mobile-sage-temporary-message] groq stream create failed", error);
      return null;
    });
  logSageTiming({
    durationMs: performance.now() - groqStartedAt,
    metadata: {
      maxCompletionTokens,
      model,
      route: "mobile-temporary",
      userId: user.id,
    },
    phase: "groq-stream-create",
  });

  if (!groqStream) {
    if (payload.data.persistedSessionId) await deleteSageSessionWithoutAnswer(payload.data.persistedSessionId, user.id);
    return NextResponse.json({ error: "Sage could not answer right now." }, { status: 502 });
  }

  const body = streamGroqCompletion({
    groqStream,
    fallbackText: () => buildModeFallbackAnswer(mode, "Sage could not answer right now."),
    finalize: async (finalText) => {
      const finalizeStartedAt = performance.now();
      let persisted = null;
      try {
        persisted = payload.data.persistedSessionId
          ? await persistTemporarySageTurn({
              assistantText: finalText,
              message: payload.data.message,
              model,
              sessionId: payload.data.persistedSessionId,
              fileName: payload.data.fileName ?? "Uploaded document",
              temporaryContextId: payload.data.sessionId,
              userId: user.id,
            })
          : null;
        logSageTiming({
          durationMs: performance.now() - finalizeStartedAt,
          metadata: {
            answerChars: finalText.length,
            route: "mobile-temporary",
            totalMs: Math.round(performance.now() - requestStartedAt),
            userId: user.id,
          },
          phase: "finalize",
        });
      } catch (error) {
        if (payload.data.persistedSessionId) {
          await deleteSageSessionWithoutAnswer(payload.data.persistedSessionId, user.id);
        }
        throw error;
      }

      return {
        assistantMessageId: persisted?.assistantMessageId ?? "",
        model,
        text: finalText,
        userMessageId: persisted?.userMessageId ?? "",
      };
    },
  });

  return new Response(body, { headers: STREAM_RESPONSE_HEADERS });
}
