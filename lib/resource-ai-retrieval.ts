import prisma from "@/lib/prisma";

type RetrievalIntent =
  | "chapter"
  | "exam"
  | "full_document"
  | "page"
  | "specific";

type RetrievedChunk = {
  chapterTitle: string | null;
  chunkId: string;
  chunkIndex: number;
  headingPath: string[];
  pageEnd: number | null;
  pageStart: number | null;
  score: number;
  sectionId: string | null;
  sectionTitle: string | null;
  text: string;
};

type RetrievalResult = {
  citations: Array<{
    chapterTitle: string | null;
    chunkId: string;
    chunkIndex: number;
    pageEnd: number | null;
    pageStart: number | null;
    sectionId: string | null;
    sectionTitle: string | null;
  }>;
  chunks: RetrievedChunk[];
  contextText: string;
  document: {
    outline: string;
    processingStatus: string;
    title: string | null;
    warnings: string[];
  };
  intent: RetrievalIntent;
};

const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "from",
  "that",
  "this",
  "what",
  "when",
  "where",
  "which",
  "with",
  "summarize",
  "explain",
  "material",
  "document",
  "pdf",
]);

function getSearchTerms(message: string) {
  return message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term))
    .slice(0, 18);
}

function inferIntent(message: string): RetrievalIntent {
  const normalized = message.toLowerCase();

  if (/\bchapter\s+\d+|\bunit\s+\d+|\bmodule\s+\d+/.test(normalized)) {
    return "chapter";
  }

  if (/\bpage\s+\d+/.test(normalized)) {
    return "page";
  }

  if (
    normalized.includes("summarize this") ||
    normalized.includes("whole pdf") ||
    normalized.includes("entire pdf") ||
    normalized.includes("about this pdf") ||
    normalized.includes("this pdf about") ||
    normalized.includes("about this material") ||
    normalized.includes("broader way") ||
    normalized.includes("broadly") ||
    normalized.includes("overall") ||
    normalized.includes("main topics") ||
    normalized.includes("topics are in") ||
    normalized.includes("overview")
  ) {
    return "full_document";
  }

  if (
    normalized.includes("exam") ||
    normalized.includes("likely questions") ||
    normalized.includes("focus on") ||
    normalized.includes("revise")
  ) {
    return "exam";
  }

  return "specific";
}

function scoreText(text: string, terms: string[]) {
  const normalized = text.toLowerCase();
  let score = 0;

  for (const term of terms) {
    let index = normalized.indexOf(term);

    while (index !== -1) {
      score += term.length > 5 ? 4 : 1;
      index = normalized.indexOf(term, index + term.length);
    }
  }

  return score;
}

function getPageTarget(message: string) {
  const match = message.toLowerCase().match(/\bpage\s+(\d+)/);
  return match ? Number.parseInt(match[1], 10) : null;
}

function getChapterTarget(message: string) {
  const match = message
    .toLowerCase()
    .match(/\b(chapter|unit|module)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)/);

  return match ? `${match[1]} ${match[2]}` : null;
}

function getMetadataValue(metadata: unknown, key: string) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }

  const value = (metadata as Record<string, unknown>)[key];
  return typeof value === "string" ? value : null;
}

function getHeadingPath(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [];
  }

  const value = (metadata as Record<string, unknown>).headingPath;
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function formatOutline(
  sections: Array<{
    headingPath: string[];
    level: number;
    pageEnd: number | null;
    pageStart: number | null;
    title: string;
  }>,
) {
  return sections
    .slice(0, 50)
    .map((section) => {
      const indent = "  ".repeat(Math.max(section.level - 1, 0));
      const page =
        section.pageStart && section.pageEnd
          ? ` pages ${section.pageStart}-${section.pageEnd}`
          : section.pageStart
            ? ` page ${section.pageStart}`
            : "";

      return `${indent}- ${section.title}${page}`;
    })
    .join("\n");
}

function getWarnings(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [];
  }

  const pdfProcessing = (metadata as Record<string, unknown>).pdfProcessing;
  if (!pdfProcessing || typeof pdfProcessing !== "object" || Array.isArray(pdfProcessing)) {
    return [];
  }

  const warnings = (pdfProcessing as Record<string, unknown>).warnings;
  return Array.isArray(warnings)
    ? warnings.filter((item): item is string => typeof item === "string")
    : [];
}

function selectBalancedChunks<T extends { chunkIndex: number; sectionId: string | null }>(
  chunks: T[],
  limit: number,
) {
  const selected: T[] = [];
  const seenSections = new Set<string>();

  for (const chunk of chunks) {
    const key = chunk.sectionId ?? `chunk-${chunk.chunkIndex}`;
    if (seenSections.has(key)) continue;
    selected.push(chunk);
    seenSections.add(key);
    if (selected.length >= limit) return selected;
  }

  for (const chunk of chunks) {
    if (selected.includes(chunk)) continue;
    selected.push(chunk);
    if (selected.length >= limit) return selected;
  }

  return selected;
}

export async function retrieveResourceAiContext({
  maxChunks = 8,
  message,
  uploadedDocumentId,
}: {
  maxChunks?: number;
  message: string;
  uploadedDocumentId: string;
}): Promise<RetrievalResult> {
  const intent = inferIntent(message);
  const terms = getSearchTerms(message);
  const pageTarget = getPageTarget(message);
  const chapterTarget = getChapterTarget(message);

  const document = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      metadata: true,
      processingStatus: true,
      sections: {
        orderBy: { sortOrder: "asc" },
        select: {
          headingPath: true,
          level: true,
          pageEnd: true,
          pageStart: true,
          title: true,
        },
        take: 100,
      },
      summaries: {
        orderBy: { createdAt: "desc" },
        select: {
          keyPoints: true,
          kind: true,
          summary: true,
          title: true,
        },
        take: 20,
      },
    },
  });

  if (!document) {
    throw new Error("Uploaded document was not found.");
  }

  let candidateChunks: Array<{
    id: string;
    chunkIndex: number;
    pageStart: number | null;
    pageEnd: number | null;
    sectionId: string | null;
    text: string;
    metadata: any;
  }> = [];

  if (terms.length > 0) {
    const searchString = terms.join(" ");
    try {
      const rawChunks = await prisma.$queryRaw<any[]>`
        SELECT id, "chunkIndex", "pageStart", "pageEnd", "sectionId", text, metadata
        FROM "UploadedDocumentChunk"
        WHERE "uploadedDocumentId" = ${uploadedDocumentId}::uuid
          AND to_tsvector('english', text) @@ plainto_tsquery('english', ${searchString})
        ORDER BY "chunkIndex" ASC
        LIMIT 60
      `;
      candidateChunks = rawChunks.map((c) => ({
        id: c.id,
        chunkIndex: c.chunkIndex,
        pageStart: c.pageStart,
        pageEnd: c.pageEnd,
        sectionId: c.sectionId,
        text: c.text,
        metadata: c.metadata,
      }));
    } catch (error) {
      console.error("[FTS Query Failed, falling back]", error);
    }
  }

  if (candidateChunks.length === 0 || pageTarget) {
    const orConditions: any[] = [];
    if (terms.length > 0 && candidateChunks.length === 0) {
      orConditions.push(
        ...terms.map((term) => ({
          text: {
            contains: term,
            mode: "insensitive" as const,
          },
        })),
      );
    }
    if (pageTarget) {
      orConditions.push({
        pageStart: { lte: pageTarget },
        pageEnd: { gte: pageTarget },
      });
    }

    const prismaChunks = await prisma.uploadedDocumentChunk.findMany({
      where: {
        uploadedDocumentId,
        ...(orConditions.length > 0 ? { OR: orConditions } : {}),
      },
      select: {
        chunkIndex: true,
        id: true,
        metadata: true,
        pageEnd: true,
        pageStart: true,
        sectionId: true,
        text: true,
      },
      orderBy: { chunkIndex: "asc" },
      take: orConditions.length > 0 ? 60 : 40,
    });

    if (pageTarget) {
      for (const pc of prismaChunks) {
        if (!candidateChunks.some((c) => c.id === pc.id)) {
          candidateChunks.push(pc);
        }
      }
    } else {
      candidateChunks = prismaChunks;
    }
  }

  const outline = formatOutline(document.sections);
  const warnings = getWarnings(document.metadata);
  const ranked = candidateChunks
    .map((chunk) => {
      const headingPath = getHeadingPath(chunk.metadata);
      const sectionTitle = getMetadataValue(chunk.metadata, "sectionTitle");
      const chapterTitle = getMetadataValue(chunk.metadata, "chapterTitle");
      const searchableText = [
        chunk.text,
        sectionTitle,
        chapterTitle,
        headingPath.join(" "),
      ]
        .filter(Boolean)
        .join(" ");
      let score = terms.length > 0 ? scoreText(searchableText, terms) : 0;

      if (
        pageTarget &&
        chunk.pageStart &&
        chunk.pageEnd &&
        pageTarget >= chunk.pageStart &&
        pageTarget <= chunk.pageEnd
      ) {
        score += 100;
      }

      if (
        chapterTarget &&
        headingPath.join(" ").toLowerCase().includes(chapterTarget)
      ) {
        score += 80;
      }

      return {
        chapterTitle,
        chunkId: chunk.id,
        chunkIndex: chunk.chunkIndex,
        headingPath,
        pageEnd: chunk.pageEnd,
        pageStart: chunk.pageStart,
        score,
        sectionId: chunk.sectionId,
        sectionTitle,
        text: chunk.text,
      };
    })
    .sort((first, second) => {
      if (second.score !== first.score) return second.score - first.score;
      return first.chunkIndex - second.chunkIndex;
    });

  const selected =
    intent === "full_document" || intent === "exam"
      ? selectBalancedChunks(ranked, maxChunks)
      : ranked.some((chunk) => chunk.score > 0)
        ? ranked.filter((chunk) => chunk.score > 0).slice(0, maxChunks)
        : ranked.slice(0, Math.min(maxChunks, 6));

  const selectedIndexes = new Set(selected.map((chunk) => chunk.chunkIndex));
  const withNeighbors = [...selected];

  for (const chunk of selected) {
    for (const neighborIndex of [chunk.chunkIndex - 1, chunk.chunkIndex + 1]) {
      if (selectedIndexes.has(neighborIndex)) continue;
      const neighbor = ranked.find((item) => item.chunkIndex === neighborIndex);
      if (neighbor && withNeighbors.length < maxChunks + 4) {
        withNeighbors.push({ ...neighbor, score: Math.max(neighbor.score, 1) });
        selectedIndexes.add(neighborIndex);
      }
    }
  }

  const chunks = withNeighbors.sort((first, second) => first.chunkIndex - second.chunkIndex);
  const summaries = document.summaries
    .sort((first, second) => {
      if (first.kind === "DOCUMENT" && second.kind !== "DOCUMENT") return -1;
      if (first.kind !== "DOCUMENT" && second.kind === "DOCUMENT") return 1;
      return 0;
    })
    .slice(0, 10)
    .map((summary) => {
      const title = summary.title ? `${summary.title}: ` : "";
      const points =
        summary.keyPoints.length > 0
          ? `\nKey points: ${summary.keyPoints.slice(0, 6).join("; ")}`
          : "";

      return `[${summary.kind}] ${title}${summary.summary}${points}`;
    })
    .join("\n\n");
  const chunkText = chunks
    .map((chunk, index) => {
      const page =
        chunk.pageStart && chunk.pageEnd
          ? `pages ${chunk.pageStart}-${chunk.pageEnd}`
          : chunk.pageStart
            ? `page ${chunk.pageStart}`
            : `chunk ${chunk.chunkIndex + 1}`;
      const heading = chunk.headingPath.length > 0 ? chunk.headingPath.join(" > ") : "Unsectioned";

      return `[Source ${index + 1}, ${page}, ${heading}]\n${chunk.text}`;
    })
    .join("\n\n---\n\n");

  return {
    citations: chunks.map((chunk) => ({
      chapterTitle: chunk.chapterTitle,
      chunkId: chunk.chunkId,
      chunkIndex: chunk.chunkIndex,
      pageEnd: chunk.pageEnd,
      pageStart: chunk.pageStart,
      sectionId: chunk.sectionId,
      sectionTitle: chunk.sectionTitle,
    })),
    chunks,
    contextText: [
      outline ? `Document outline:\n${outline}` : null,
      summaries ? `Stored summaries:\n${summaries}` : null,
      `Relevant chunks:\n${chunkText}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
    document: {
      outline,
      processingStatus: document.processingStatus,
      title: null,
      warnings,
    },
    intent,
  };
}
