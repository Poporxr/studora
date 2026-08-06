import { NextResponse } from "next/server";

import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import type { ResourceAiToolId } from "@/lib/resource-ai-tools";
import { resolveResourceAiContext } from "@/lib/student-resource-ai-context";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isResourceAiToolId(value: string | null): value is ResourceAiToolId {
  return (
    value === "assignment-analyzer" ||
    value === "flashcard-generator" ||
    value === "note-summarizer" ||
    value === "pdf-chat" ||
    value === "quiz-generator" ||
    value === "sage"
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ resourceId: string }> },
) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:resource-ai-context:${user.id}`,
    limit: 120,
    message: "Too many AI resource checks. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const requestUrl = new URL(request.url);
  const toolId = requestUrl.searchParams.get("tool");

  if (!isResourceAiToolId(toolId)) {
    return NextResponse.json(
      { error: "A valid AI tool is required." },
      { status: 400 },
    );
  }

  const { resourceId } = await params;

  try {
    const context = await resolveResourceAiContext({
      includeContent: false,
      resourceId,
      toolId,
      user,
    });

    return NextResponse.json(
      {
        document: context.document,
        resource: context.resource,
        truncated: context.truncated,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not load this resource for AI.",
      },
      { status: 400 },
    );
  }
}
