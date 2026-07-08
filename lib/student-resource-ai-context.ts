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

export async function resolveResourceAiContext(options: ResolveResourceAiContextOptions): Promise<ResolvedResourceAiContext> {
  const {
    includeContent = true,
    maxChars = 8_000,
    resourceId,
    toolId,
    user,
  } = options;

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
      id: resource.id,
      pageCount: file.pageCount,
      title: resource.title,
      type: resource.type,
    },
    truncated,
  };
}
