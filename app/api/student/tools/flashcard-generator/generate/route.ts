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
import { checkFlashcardGeneratorAccess } from "@/lib/student-tool-access";

export const runtime = "nodejs";

const MIN_INPUT_CHARS = 3;
const MAX_INPUT_CHARS = 12000;

const requestSchema = z.object({
  notes: z.string().trim().min(MIN_INPUT_CHARS).max(MAX_INPUT_CHARS),
  cardCount: z.number().int().min(5).max(30),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  style: z.enum(["Q&A (Front/Back)", "Definition / Term", "Prompt / Recall"]),
});

const flashcardSchema = z.object({
  front: z.string().trim().min(8).max(220),
  back: z.string().trim().min(12).max(600),
  hint: z.string().trim().min(4).max(180).optional(),
});

const deckSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(12).max(260),
  cards: z.array(flashcardSchema).min(5).max(30),
});
type GeneratedFlashcard = z.infer<typeof flashcardSchema>;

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

function truncateValue(value: string, maxLength: number) {
  const trimmed = value.trim().replace(/\s+/g, " ");

  if (trimmed.length <= maxLength) return trimmed;

  return `${trimmed.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
}

function getStringValue(
  value: unknown,
  fallback: string,
  { minLength = 1, maxLength = 220 } = {},
) {
  if (typeof value !== "string") return fallback;

  const trimmed = truncateValue(value, maxLength);

  return trimmed.length >= minLength ? trimmed : fallback;
}

function parseJsonObject(content: string) {
  try {
    return JSON.parse(content);
  } catch {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) return null;

    try {
      return JSON.parse(content.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

function inferTitle(notes: string) {
  const firstLine = notes
    .split(/\n+/)
    .map((line) => line.trim())
    .find(Boolean);

  return firstLine ? truncateValue(firstLine, 80) : "Generated Flashcard Deck";
}

function normalizeDeck({
  cardCount,
  notes,
  parsedContent,
}: {
  cardCount: number;
  notes: string;
  parsedContent: unknown;
}) {
  if (!parsedContent || typeof parsedContent !== "object") return null;

  const source = parsedContent as Record<string, unknown>;
  const sourceCards = Array.isArray(source.cards) ? source.cards : [];
  const cards: GeneratedFlashcard[] = [];

  for (const item of sourceCards) {
    if (!item || typeof item !== "object") continue;

    const card = item as Record<string, unknown>;
    const normalizedCard = {
      front: getStringValue(card.front, "", { minLength: 8, maxLength: 220 }),
      back: getStringValue(card.back, "", { minLength: 12, maxLength: 600 }),
      hint: getStringValue(card.hint, "Recall the main concept before flipping.", {
        minLength: 4,
        maxLength: 180,
      }),
    };

    if (normalizedCard.front && normalizedCard.back) {
      cards.push(normalizedCard);
    }

    if (cards.length >= cardCount) break;
  }

  const normalized = {
    title: getStringValue(source.title, inferTitle(notes), {
      minLength: 3,
      maxLength: 100,
    }),
    description: getStringValue(
      source.description,
      "A generated study deck built from the pasted notes.",
      { minLength: 12, maxLength: 260 },
    ),
    cards,
  };
  const parsed = deckSchema.safeParse(normalized);

  return parsed.success ? parsed.data : null;
}

function getDifficultyInstruction(difficulty: string) {
  if (difficulty === "Easy") {
    return "Make direct recall cards with simple wording and clear answers.";
  }

  if (difficulty === "Hard") {
    return "Make concept-heavy cards that test understanding, comparison, application, and exam recall.";
  }

  return "Balance factual recall with conceptual understanding.";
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
      { error: "Enter a topic or paste notes, then choose a valid card count." },
      { status: 400 },
    );
  }

  const input = payload.data;
  const access = await checkFlashcardGeneratorAccess({
    cardCount: input.cardCount,
    inputChars: input.notes.length,
    user,
  });

  if (!access.allowed) {
    return NextResponse.json(
      { error: access.error ?? "Your plan cannot generate this flashcard deck." },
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
      temperature: 0.2,
      max_completion_tokens: 4200,
      messages: [
        {
          role: "system",
          content:
            "You generate high-quality study flashcards from a student topic or pasted notes. Cards must be concise, accurate, and exam-useful.",
        },
        {
          role: "user",
          content: [
            `Card count: ${input.cardCount}`,
            `Difficulty: ${input.difficulty}`,
            `Card style: ${input.style}`,
            getDifficultyInstruction(input.difficulty),
            input.notes.length < 80
              ? "The input may be a short topic instead of full notes. If so, create a focused beginner-friendly deck about that topic using reliable general academic knowledge."
              : "Use the provided notes as the source of truth. Do not add unsupported details.",
            "Return exactly the requested number of useful flashcards when possible.",
            "Avoid duplicate cards. Make each front a clear prompt and each back a complete answer.",
            "Topic or notes:",
            input.notes,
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
    .catch(() => null);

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

  const deck = normalizeDeck({
    cardCount: input.cardCount,
    notes: input.notes,
    parsedContent: parseJsonObject(content),
  });

  if (!deck) {
    return NextResponse.json(
      { error: "Generated flashcards were incomplete. Try a clearer note." },
      { status: 502 },
    );
  }

  const tool = await prisma.tool.upsert({
    where: { key: ToolKey.FLASHCARD_GENERATOR },
    update: { isEnabled: true },
    create: {
      key: ToolKey.FLASHCARD_GENERATOR,
      name: "Flashcard Generator",
      description: "Turn notes into revision flashcards.",
      tier: ToolTier.FREE,
    },
  });
  const savedSession = await prisma.toolSession.create({
    data: {
      userId: user.id,
      toolId: tool.id,
      title: deck.title,
      status: ToolSessionStatus.COMPLETED,
      isSaved: true,
      input,
      output: {
        ...deck,
        difficulty: input.difficulty,
        model,
        style: input.style,
      },
      completedAt: new Date(),
      flashcardDeck: {
        create: {
          title: deck.title,
          description: deck.description,
          cards: {
            create: deck.cards.map((card, index) => ({
              front: card.front,
              back: card.back,
              hint: card.hint,
              sortOrder: index,
            })),
          },
        },
      },
    },
  });

  return NextResponse.json(
    {
      sessionId: savedSession.id,
      ...deck,
      difficulty: input.difficulty,
      style: input.style,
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
