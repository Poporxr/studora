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
import {
  resolveResourceAiContext,
  resolveUploadedDocumentAiContext,
  type ResolvedResourceAiContext,
} from "@/lib/student-resource-ai-context";
import { checkFlashcardGeneratorAccess } from "@/lib/student-tool-access";

export const runtime = "nodejs";

const MIN_INPUT_CHARS = 20;
const MAX_INPUT_CHARS = 8000;

const requestSchema = z
  .object({
    cardCount: z.number().int().min(5).max(30).default(10),
    difficulty: z.enum(["Easy", "Medium", "Hard"]).default("Medium"),
    input: z.string().trim().max(MAX_INPUT_CHARS).optional(),
    resourceId: z.string().trim().min(1).optional(),
    uploadedDocumentId: z.string().uuid().optional(),
    style: z
      .enum(["Q&A (Front/Back)", "Definition / Term", "Prompt / Recall"])
      .default("Q&A (Front/Back)"),
  })
  .superRefine((value, context) => {
    if (value.resourceId || value.uploadedDocumentId) return;

    if (!value.input || value.input.length < MIN_INPUT_CHARS) {
      context.addIssue({
        code: "custom",
        message: "Enter at least 20 characters or a focused topic.",
        path: ["input"],
      });
    }
  });

const generatedDeckSchema = z.object({
  cards: z
    .array(
      z.object({
        back: z.string().trim().min(1),
        front: z.string().trim().min(1),
        hint: z.string().trim().optional(),
      }),
    )
    .min(1),
  description: z.string().trim().min(1),
  title: z.string().trim().min(1),
});

function buildGroqSchema() {
  return {
    type: "object",
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      cards: {
        type: "array",
        items: {
          type: "object",
          properties: {
            front: { type: "string" },
            back: { type: "string" },
            hint: { type: "string" },
          },
          required: ["front", "back", "hint"],
          additionalProperties: false,
        },
      },
    },
    required: ["title", "description", "cards"],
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
    key: `studora:ratelimit:flashcard-generator:${user.id}`,
    limit: 20,
    windowSeconds: 60 * 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Flashcard generation limit reached. Try again later." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  if (!process.env.FLASHCARD_GENERATOR_GROQ_API_KEY) {
    return NextResponse.json(
      { error: "Flashcard generator is temporarily unavailable." },
      { status: 500 },
    );
  }

  const payload = requestSchema.safeParse(
    await request.json().catch(() => null),
  );

  if (!payload.success) {
    return NextResponse.json(
      { error: "Enter at least 20 characters or a focused topic." },
      { status: 400 },
    );
  }

  const { cardCount, difficulty, resourceId, uploadedDocumentId, style } = payload.data;
  let resourceContext: ResolvedResourceAiContext | null = null;

  if (resourceId) {
    try {
      resourceContext = await resolveResourceAiContext({
        maxChars: MAX_INPUT_CHARS,
        resourceId,
        toolId: "flashcard-generator",
        user,
      });
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Could not load this resource for flashcards.",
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
              : "Could not load this document for flashcards.",
        },
        { status: 400 },
      );
    }
  }

  const input = resourceContext?.content ?? payload.data.input?.trim() ?? "";
  const access = await checkFlashcardGeneratorAccess({
    cardCount,
    inputChars: input.length,
    user,
  });

  if (!access.allowed) {
    return NextResponse.json(
      { error: access.error ?? "Your plan cannot generate this deck." },
      { status: 403 },
    );
  }

  const groq = new Groq({
    apiKey: process.env.FLASHCARD_GENERATOR_GROQ_API_KEY,
  });
  const model =
    process.env.FLASHCARD_GENERATOR_GROQ_MODEL || "openai/gpt-oss-20b";
  const completion = await groq.chat.completions
    .create({
      model,
      temperature: 0.25,
      max_completion_tokens: 3600,
      messages: [
        {
          role: "system",
          content:
            "You create accurate student flashcards from supplied study material. Stay faithful to the source and make each card useful for active recall.",
        },
        {
          role: "user",
          content: [
            `Generate ${cardCount} flashcards.`,
            `Difficulty: ${difficulty}.`,
            `Card style: ${style}.`,
            resourceContext
              ? `Source resource: ${resourceContext.resource.title}. ${
                  resourceContext.truncated
                    ? "The supplied content was shortened to fit this request."
                    : "Use the supplied resource content."
                }`
              : "Source text/topic:",
            input,
          ].join("\n\n"),
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "studora_flashcard_deck",
          strict: true,
          schema: buildGroqSchema(),
        },
      },
    })
    .catch((error) => {
      console.error("[Groq Flashcard Generator Error]", error);
      return null;
    });

  if (!completion) {
    return NextResponse.json(
      { error: "Groq could not generate flashcards right now." },
      { status: 502 },
    );
  }

  const content = completion.choices[0]?.message.content;

  if (!content) {
    return NextResponse.json(
      { error: "Groq did not return flashcard content." },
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
  const generated = generatedDeckSchema.safeParse(parsedContent);

  if (!generated.success) {
    console.error("[flashcard-generator] invalid generated deck", {
      issues: generated.error.issues.map((issue) => ({
        message: issue.message,
        path: issue.path.join("."),
      })),
      resourceMode: Boolean(resourceContext),
    });

    return NextResponse.json(
      { error: "Generated flashcards did not match the expected format." },
      { status: 502 },
    );
  }

  const cards = generated.data.cards.slice(0, cardCount).map((card, index) => ({
    back: card.back.slice(0, 1200),
    front: card.front.slice(0, 500),
    hint: card.hint?.slice(0, 240) || null,
    id: `generated-${index + 1}`,
  }));
  const title = generated.data.title.slice(0, 160);
  const description = generated.data.description.slice(0, 500);
  const tool = await prisma.tool.findUnique({
    where: { key: ToolKey.FLASHCARD_GENERATOR },
    select: { id: true },
  });

  if (!tool) {
    return NextResponse.json(
      { error: "Flashcard Generator tool is temporarily unavailable." },
      { status: 500 },
    );
  }

  const savedSession = await prisma.toolSession.create({
    data: {
      completedAt: new Date(),
      input: {
        cardCount,
        difficulty,
        input,
        mode: resourceContext ? "resource" : "text",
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
        style,
      },
      isSaved: true,
      output: {
        cards,
        description,
        model,
        title,
      },
      status: ToolSessionStatus.COMPLETED,
      title,
      toolId: tool.id,
      uploadedDocumentId: resourceContext?.document.id,
      userId: user.id,
      flashcardDeck: {
        create: {
          cards: {
            create: cards.map((card, index) => ({
              back: card.back,
              front: card.front,
              hint: card.hint,
              sortOrder: index,
            })),
          },
          description,
          title,
        },
      },
    },
  });

  return NextResponse.json(
    {
      cards,
      description,
      sessionId: savedSession.id,
      title,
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
    console.error("Flashcard generation failed", error);

    return NextResponse.json(
      { error: "Flashcard generation is temporarily unavailable. Try again." },
      { status: 500 },
    );
  }
}
