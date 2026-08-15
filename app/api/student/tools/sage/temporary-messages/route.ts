import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import { persistTemporarySageTurn } from "@/lib/sage-temporary-sessions";
import { checkSageAccess } from "@/lib/student-tool-access";
import { getTemporaryPdfContext } from "@/lib/temporary-pdf-cache";
import { STREAM_RESPONSE_HEADERS, streamGroqCompletion } from "@/lib/ai-text-stream";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_CONTEXT_CHARS = 16000;

type TemporaryPdfChunk = {
  content?: unknown;
  text?: unknown;
};

const requestSchema = z.object({
  context: z.string().trim().max(MAX_CONTEXT_CHARS).optional(),
  sessionId: z.string().trim().min(1).optional(),
  fileName: z.string().trim().max(180).optional(),
  message: z.string().trim().min(2).max(1000),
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

function getTemporaryChunkText(chunk: TemporaryPdfChunk) {
  if (typeof chunk.text === "string") return chunk.text;
  if (typeof chunk.content === "string") return chunk.content;
  return "";
}

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:sage-temporary-message:${user.id}`,
    limit: 30,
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
      { error: "Enter a valid question and PDF context." },
      { status: 400 },
    );
  }

  const access = await checkSageAccess({
    feature: "document",
    inputChars: payload.data.message.length,
    user,
  });
  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: 429 });
  }

  let context = payload.data.context ?? "";
  if (payload.data.sessionId) {
    const tempContext = await getTemporaryPdfContext(payload.data.sessionId);
    if (tempContext && Array.isArray(tempContext.chunks)) {
      context = tempContext.chunks
        .map((chunk: TemporaryPdfChunk) => getTemporaryChunkText(chunk))
        .filter(Boolean)
        .join("\n\n")
        .slice(0, MAX_CONTEXT_CHARS);
    }
  }

  if (context.length === 0) {
    return NextResponse.json(
      {
        error:
          "This PDF doesn't have enough readable text to answer from. Try a different page or document.",
      },
      { status: 400 },
    );
  }

  const groq = new Groq({ apiKey: process.env.SAGE_GROQ_API_KEY });
  const model = process.env.SAGE_GROQ_MODEL || "openai/gpt-oss-20b";
  const recentMessages = (payload.data.recentMessages ?? []).map((message) => ({
    content: message.text,
    role: message.role === "user" ? ("user" as const) : ("assistant" as const),
  }));
  const groqStream = await groq.chat.completions
    .create({
      model,
      stream: true,
      temperature: 0.25,
      max_completion_tokens: 1600,
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content: [
            "You are Sage, Studora's study assistant for a temporary uploaded PDF.",
            "Keep answers centered on the supplied PDF context.",
            "You may explain, simplify, give examples, and help with study planning when it helps the student.",
            "Clearly separate PDF-supported points from general study advice when needed.",
            "You are the only study tool here -- when asked for a quiz, flashcards, a summary, or assignment help, do it yourself directly in the conversation rather than suggesting a different tool.",
            "For a quiz: write clear numbered questions from the material, then a separate answer key afterward.",
            "For flashcards: write a markdown list of front/back pairs (e.g. **Q:** ... / **A:** ...).",
            "For a summary: give a structured overview with headings and key points.",
            "For assignment help: read the assignment/rubric text the student gives you, then explain how the supplied PDF context addresses each requirement.",
            "Never answer by repeating only the user's question.",
            "Use readable markdown with short headings, bullets, and numbered steps.",
            "Do not use a table unless the user asks for comparison, differentiation, differences, or a table.",
          ].join(" "),
        },
        {
          role: "user",
          content: [
            `PDF file: ${payload.data.fileName ?? "Temporary upload"}`,
            "Readable PDF context:",
            context,
          ].join("\n\n"),
        },
        ...recentMessages.slice(-4),
        {
          role: "user",
          content: wantsComparisonTable(payload.data.message)
            ? `${payload.data.message}\n\nUse a markdown table only if it improves the comparison.`
            : `${payload.data.message}\n\nAnswer directly with concise paragraphs and bullets.`,
        },
      ],
    })
    .catch(() => null);

  if (!groqStream) {
    return NextResponse.json(
      { error: "Sage could not answer right now." },
      { status: 502 },
    );
  }

  const body = streamGroqCompletion({
    groqStream,
    fallbackText: () => "Sage could not answer right now.",
    finalize: async (finalText) => {
      const persisted = payload.data.persistedSessionId
        ? await persistTemporarySageTurn({
            assistantText: finalText,
            message: payload.data.message,
            model,
            sessionId: payload.data.persistedSessionId,
            fileName: payload.data.fileName ?? "Uploaded document",
            temporaryContextId: payload.data.sessionId ?? payload.data.persistedSessionId,
            userId: user.id,
          })
        : null;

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
