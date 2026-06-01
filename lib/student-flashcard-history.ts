import { Prisma, ToolKey } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import type { FlashcardDeck } from "@/app/(student)/student/_components/tools/flashcard-generator/student-flashcard-generator-types";

export type StudentFlashcardHistoryItem = FlashcardDeck & {
  id: string;
  cardCount: number;
  createdAt: string;
  inputPreview: string;
};

const flashcardInclude = {
  flashcardDeck: {
    include: {
      cards: {
        orderBy: { sortOrder: "asc" },
      },
    },
  },
} satisfies Prisma.ToolSessionInclude;

type ToolSessionWithFlashcards = Prisma.ToolSessionGetPayload<{
  include: typeof flashcardInclude;
}>;

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function mapFlashcardDeck(
  session: ToolSessionWithFlashcards,
): StudentFlashcardHistoryItem | null {
  if (!session.flashcardDeck) return null;

  const input = isRecord(session.input) ? session.input : {};
  const output = isRecord(session.output) ? session.output : {};
  const cards = session.flashcardDeck.cards.map((card) => ({
    back: card.back,
    front: card.front,
    hint: card.hint ?? undefined,
    id: card.id,
  }));

  return {
    id: session.id,
    sessionId: session.id,
    title:
      session.flashcardDeck.title ??
      session.title ??
      getString(output.title, "Flashcard deck"),
    description: session.flashcardDeck.description ?? getString(output.description, ""),
    difficulty: getString(output.difficulty, "Medium") as FlashcardDeck["difficulty"],
    style: getString(output.style, "Q&A (Front/Back)") as FlashcardDeck["style"],
    cards,
    cardCount: cards.length,
    createdAt: formatDate(session.createdAt),
    inputPreview: getString(input.notes, "").slice(0, 180),
  };
}

export async function getStudentFlashcardHistory(userId: string) {
  const sessions = await prisma.toolSession.findMany({
    where: {
      userId,
      deletedAt: null,
      tool: {
        key: ToolKey.FLASHCARD_GENERATOR,
      },
    },
    include: flashcardInclude,
    orderBy: { createdAt: "desc" },
  });

  return sessions
    .map((session) => mapFlashcardDeck(session))
    .filter((session): session is StudentFlashcardHistoryItem => session !== null);
}

export async function getStudentFlashcardHistoryItem({
  deckId,
  userId,
}: {
  deckId: string;
  userId: string;
}) {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(deckId)) {
    return null;
  }

  const session = await prisma.toolSession.findFirst({
    where: {
      id: deckId,
      userId,
      deletedAt: null,
      tool: {
        key: ToolKey.FLASHCARD_GENERATOR,
      },
    },
    include: flashcardInclude,
  });

  return session ? mapFlashcardDeck(session) : null;
}
