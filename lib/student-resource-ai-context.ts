import { UploadedDocumentProcessingStatus } from "@/app/generated/prisma/client";
import type { ResourceAiToolId } from "@/lib/resource-ai-tools";
import { getResourceAiTools } from "@/lib/resource-ai-tools";
import type { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { getAccessibleStudentResource } from "@/lib/student-resource-access";

type StudentUser = Awaited<ReturnType<typeof requireStudentUser>>;

type ResolveResourceAiContextOptions = {
  includeContent?: boolean;
  maxChars?: number;
  resourceId: string;
  toolId: ResourceAiToolId;
  user: StudentUser;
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
    id: string;
    pageCount: number | null;
    title: string;
    type: string;
  };
  truncated: boolean;
};

function getBalancedChunks(
  chunks: Array<{ chunkIndex: number; sectionId: string | null; text: string }>,
) {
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

  return selected.sort((first, second) => first.chunkIndex - second.chunkIndex);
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

export async function resolveResourceAiContext({
  includeContent = true,
  maxChars = 8_000,
  resourceId,
  toolId,
  user,
}: ResolveResourceAiContextOptions): Promise<ResolvedResourceAiContext> {
  const accessibleResource = await getAccessibleStudentResource(resourceId, user);

  if (!accessibleResource) {
    throw new Error("Resource not found.");
  }

  const resource = await prisma.resource.findFirst({
    where: {
      deletedAt: null,
      id: accessibleResource.id,
    },
    select: {
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          fileName: true,
          pageCount: true,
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
                    take: 50,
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
      title: true,
      type: true,
    },
  });

  if (!resource) {
    throw new Error("Resource not found.");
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

  const { content, truncated } = includeContent
    ? joinChunksWithinLimit(document.chunks, maxChars, summaryContext)
    : { content: "", truncated: false };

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
      id: resource.id,
      pageCount: file.pageCount,
      title: resource.title,
      type: resource.type,
    },
    truncated,
  };
}

export async function resolveUploadedDocumentAiContext({
  maxChars = 8000,
  uploadedDocumentId,
  user,
}: {
  maxChars?: number;
  uploadedDocumentId: string;
  user: { id: string };
}): Promise<ResolvedResourceAiContext> {
  const document = await prisma.uploadedDocument.findFirst({
    where: {
      id: uploadedDocumentId,
      ownerId: user.id,
      deletedAt: null,
    },
    select: {
      _count: {
        select: {
          chunks: true,
        },
      },
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: {
          chunkIndex: true,
          sectionId: true,
          text: true,
        },
        take: 50,
      },
      fileName: true,
      id: true,
      processingError: true,
      processingStatus: true,
      summaries: {
        orderBy: { createdAt: "desc" },
        select: {
          keyPoints: true,
          kind: true,
          summary: true,
          title: true,
        },
        take: 12,
      },
    },
  });

  if (!document) {
    throw new Error("Uploaded document was not found.");
  }

  const processingStatus =
    document.processingStatus !== UploadedDocumentProcessingStatus.READY &&
    document._count.chunks > 0
      ? UploadedDocumentProcessingStatus.READY
      : document.processingStatus;

  const isReady =
    processingStatus === UploadedDocumentProcessingStatus.READY ||
    processingStatus === UploadedDocumentProcessingStatus.READY_WITH_WARNINGS ||
    processingStatus === UploadedDocumentProcessingStatus.LOW_CONFIDENCE_EXTRACTION;

  if (!isReady) {
    throw new Error(
      document.processingError || "AI processing is not ready for this document yet.",
    );
  }

  if (document._count.chunks === 0) {
    throw new Error("No prepared text chunks are available for this document.");
  }

  const summaryContext = formatSummaryContext(document.summaries);
  const { content, truncated } = joinChunksWithinLimit(
    document.chunks,
    maxChars,
    summaryContext,
  );

  if (content.length === 0) {
    throw new Error("No readable text is available for this document.");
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
      fileName: document.fileName,
      id: "", // Temporary documents don't have a resource ID
      pageCount: null,
      title: document.fileName,
      type: "PDF",
    },
    truncated,
  };
}
