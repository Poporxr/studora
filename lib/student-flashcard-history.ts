import { Prisma, ToolKey } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export type StudentFlashcardHistoryCard = {
  id: string;
  back: string;
  front: string;
  hint: string | null;
};

export type StudentFlashcardHistoryDeck = {
  id: string;
  cardCount: number;
  cards: StudentFlashcardHistoryCard[];
  createdAt: string;
  description: string;
  difficulty: string;
  sourceName: string;
  sourceType: "Resource" | "Text";
  style: string;
  title: string;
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

function mapDeck(
  session: ToolSessionWithFlashcards,
): StudentFlashcardHistoryDeck | null {
  if (!session.flashcardDeck) return null;

  const input = isRecord(session.input) ? session.input : {};
  const resource = isRecord(input.resource) ? input.resource : null;
  const mode = getString(input.mode, "text");
  const sourceType = mode === "resource" ? "Resource" : "Text";
  const sourceName =
    sourceType === "Resource"
      ? getString(resource?.title, "Prepared resource")
      : getString(input.input, "Pasted text or topic").slice(0, 90);

  return {
    id: session.id,
    cardCount: session.flashcardDeck.cards.length,
    cards: session.flashcardDeck.cards.map((card) => ({
      back: card.back,
      front: card.front,
      hint: card.hint,
      id: card.id,
    })),
    createdAt: formatDate(session.createdAt),
    description: session.flashcardDeck.description ?? "Generated flashcard deck.",
    difficulty: getString(input.difficulty, "Medium"),
    sourceName,
    sourceType,
    style: getString(input.style, "Q&A (Front/Back)"),
    title: session.flashcardDeck.title,
  };
}

export async function getStudentFlashcardHistoryDecks(userId: string) {
  const sessions = await prisma.toolSession.findMany({
    where: {
      deletedAt: null,
      tool: {
        key: ToolKey.FLASHCARD_GENERATOR,
      },
      userId,
    },
    include: flashcardInclude,
    orderBy: { createdAt: "desc" },
  });

  return sessions
    .map((session) => mapDeck(session))
    .filter((deck): deck is StudentFlashcardHistoryDeck => deck !== null);
}

export async function getStudentFlashcardHistoryDeck({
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
      deletedAt: null,
      id: deckId,
      tool: {
        key: ToolKey.FLASHCARD_GENERATOR,
      },
      userId,
    },
    include: flashcardInclude,
  });

  return session ? mapDeck(session) : null;
}
