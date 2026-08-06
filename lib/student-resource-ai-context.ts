import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import type { ResourceAiToolId } from "@/lib/resource-ai-tools";
import { getResourceAiTools } from "@/lib/resource-ai-tools";
import type { requireStudentUser } from "@/lib/auth/current-user";
import { searchHybridChunks } from "@/lib/chunk-retrieval";
import prisma from "@/lib/prisma";
import { buildAccessibleResourceWhere, getStudentCourseIds } from "@/lib/student-resource-access";

type StudentUser = Awaited<ReturnType<typeof requireStudentUser>>;

type ResolveResourceAiContextOptions = {
  includeContent?: boolean;
  maxChars?: number;
  resourceId: string;
  toolId: ResourceAiToolId;
  user: StudentUser;
  userPrompt?: string;
};

export type ResolvedResourceAiContext = {
	content: string;
	document: {
		chunkCount: number;
		id: string;
		processingError: string | null;
		processingStatus: UploadedDocumentProcessingStatus;
	};
	resource: {
		fileName: string;
		fileUrl: string | null;
		id: string;
		mimeType: string | null;
		pageCount: number | null;
		sizeBytes: number | null;
		thumbnailUrl: string | null;
		title: string;
		type: string;
	};
	truncated: boolean;
};

function getBalancedChunks(
  chunks: Array<{ chunkIndex: number; sectionId: string | null; text: string }>,
) {
  // One chunk per section first (breadth across the whole document), then
  // backfill with the rest in original order. `joinChunksWithinLimit` below
  // consumes this array in order and stops once it hits the char budget, so
  // this ordering is what determines whether a large document gets balanced
  // coverage or just its first few pages.
  const selected: typeof chunks = [];
  const seenSections = new Set<string>();

  for (const chunk of chunks) {
    const key = chunk.sectionId ?? `chunk-${chunk.chunkIndex}`;
    if (seenSections.has(key)) continue;

    selected.push(chunk);
    seenSections.add(key);
  }

  for (const chunk of chunks) {
    if (!selected.includes(chunk)) {
      selected.push(chunk);
    }
  }

  return selected;
}

function joinChunksWithinLimit(
  chunks: Array<{ chunkIndex: number; sectionId: string | null; text: string }>,
  maxChars: number,
  summaryContext = "",
) {
  let content = summaryContext.trim();
  let truncated = false;

  for (const chunk of getBalancedChunks(chunks)) {
    const next = content ? `${content}\n\n${chunk.text}` : chunk.text;

    if (next.length <= maxChars) {
      content = next;
      continue;
    }

    const remainingChars = maxChars - content.length - (content ? 2 : 0);

    if (remainingChars > 200) {
      content = content
        ? `${content}\n\n${chunk.text.slice(0, remainingChars).trim()}`
        : chunk.text.slice(0, maxChars).trim();
    }

    truncated = true;
    break;
  }

  return {
    content: content.trim(),
    truncated,
  };
}

function formatSummaryContext(
  summaries: Array<{
    keyPoints: string[];
    kind: string;
    summary: string;
    title: string | null;
  }>,
) {
  const sorted = [...summaries].sort((first, second) => {
    if (first.kind === "DOCUMENT" && second.kind !== "DOCUMENT") return -1;
    if (first.kind !== "DOCUMENT" && second.kind === "DOCUMENT") return 1;
    return 0;
  });

  const content = sorted
    .slice(0, 6)
    .map((summary) => {
      const title = summary.title ? `${summary.title}: ` : "";
      const points =
        summary.keyPoints.length > 0
          ? `\nKey points: ${summary.keyPoints.slice(0, 5).join("; ")}`
          : "";

      return `[${summary.kind}] ${title}${summary.summary}${points}`;
    })
    .join("\n\n");

  return content ? `Prepared PDF summaries:\n${content}` : "";
}

export async function resolveResourceAiContext(options: ResolveResourceAiContextOptions): Promise<ResolvedResourceAiContext> {
  const {
    includeContent = true,
    maxChars = 8_000,
    resourceId,
    toolId,
    user,
  } = options;

  const courseIds = await getStudentCourseIds(user);

  const resource = await prisma.resource.findFirst({
    where: buildAccessibleResourceWhere(resourceId, courseIds),
    select: {
      files: {
        orderBy: { sortOrder: "asc" },
        where: { uploadedDocumentId: { not: null } },
        select: {
          fileName: true,
          mimeType: true,
          pageCount: true,
          sizeBytes: true,
          url: true,
          uploadedDocument: {
            select: {
              _count: {
                select: {
                  chunks: true,
                },
              },
              chunks: includeContent
                ? {
                    orderBy: { chunkIndex: "asc" },
                    select: {
                      chunkIndex: true,
                      sectionId: true,
                      text: true,
                    },
                  }
                : false,
              id: true,
              processingError: true,
              processingStatus: true,
              summaries: includeContent
                ? {
                    orderBy: { createdAt: "desc" },
                    select: {
                      keyPoints: true,
                      kind: true,
                      summary: true,
                      title: true,
                    },
                    take: 12,
                  }
                : false,
            },
          },
        },
        take: 1,
      },
      id: true,
      thumbnailUrl: true,
      title: true,
      type: true,
    },
  });

  if (!resource) {
    throw new Error("Resource not found.");
  }

  if (!resource.type) {
    throw new Error("AI tools are not available for non-document posts.");
  }

  const allowedTools = getResourceAiTools(resource.type);
  const toolAllowed = allowedTools.some((tool) => tool.id === toolId);

  if (!toolAllowed) {
    throw new Error("This AI tool is not available for this resource type.");
  }

  const file = resource.files[0];
  const document = file?.uploadedDocument;

  if (!file || !document) {
    throw new Error("This resource does not have an uploaded file for AI yet.");
  }

  const processingStatus =
    document.processingStatus !== UploadedDocumentProcessingStatus.READY &&
    document._count.chunks > 0
      ? UploadedDocumentProcessingStatus.READY
      : document.processingStatus;

  if (processingStatus !== UploadedDocumentProcessingStatus.READY) {
    throw new Error(
      document.processingError ||
        "AI tools are not ready for this resource yet.",
    );
  }

  if (document._count.chunks === 0) {
    throw new Error("No prepared text chunks are available for this resource.");
  }

  const summaryContext = includeContent
    ? formatSummaryContext(document.summaries)
    : "";

  let content = "";
  let truncated = false;

  if (includeContent) {
    if (options.userPrompt) {
      const hybridChunks = await searchHybridChunks(document.id, options.userPrompt, 8);
      
      if (hybridChunks.length > 0) {
        const joined = hybridChunks.map(c => c.text).join("\n\n---\n\n");
        content = summaryContext ? `${summaryContext}\n\n${joined}` : joined;
      }
    }
    
    if (!content) {
      const result = joinChunksWithinLimit(document.chunks, maxChars, summaryContext);
      content = result.content;
      truncated = result.truncated;
    }
  }

  if (includeContent && content.length === 0) {
    throw new Error("No readable text is available for this resource.");
  }

  return {
    content,
    document: {
      chunkCount: document._count.chunks,
      id: document.id,
      processingError: document.processingError,
      processingStatus,
    },
    resource: {
      fileName: file.fileName,
      fileUrl: file.url,
      id: resource.id,
      mimeType: file.mimeType,
      pageCount: file.pageCount,
      sizeBytes: file.sizeBytes,
      thumbnailUrl: resource.thumbnailUrl,
      title: resource.title,
      type: resource.type,
    },
    truncated,
  };
}
