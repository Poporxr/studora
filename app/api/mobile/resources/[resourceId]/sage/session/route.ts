import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ChatRole,
  ToolKey,
  ToolSessionStatus,
  ToolTier,
} from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { enforceSageRetentionAndGetExpiry } from "@/lib/sage-retention";
import { checkSageFeatureAccess } from "@/lib/student-tool-access";
import { resolveResourceAiContext } from "@/lib/student-resource-ai-context";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  uploadedDocumentId: z.string().uuid().optional(),
});

function toClientRole(role: ChatRole) {
  return role === ChatRole.USER ? "user" : "ai";
}

function formatBytes(bytes: number | null) {
  if (!bytes || bytes <= 0) return undefined;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Creates or resumes a Sage chat session for a resource -- mirrors the
 * website's /api/student/tools/sage/sessions route, same DB models. */
export async function POST(
  request: Request,
  props: { params: Promise<{ resourceId: string }> },
) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;

  const { resourceId } = await props.params;
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:mobile-sage-session:${user.id}`,
    limit: 60,
    message: "Too many Sage session requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const featureAccess = await checkSageFeatureAccess({ feature: "document", user });
  if (!featureAccess.allowed) {
    return NextResponse.json({ error: featureAccess.error }, { status: 403 });
  }

  const payload = bodySchema.safeParse(await request.json().catch(() => ({})));

  if (!payload.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const context = await resolveResourceAiContext({
      includeContent: false,
      resourceId,
      toolId: "sage",
      user,
    });

    if (
      payload.data.uploadedDocumentId &&
      payload.data.uploadedDocumentId !== context.document.id
    ) {
      return NextResponse.json(
        { error: "The selected document does not match this resource." },
        { status: 400 },
      );
    }

    const tool = await prisma.tool.upsert({
      where: { key: ToolKey.SAGE },
      update: { isEnabled: true },
      create: {
        key: ToolKey.SAGE,
        name: "Sage",
        description: "Chat, get quizzed, or get a summary from prepared resources.",
        tier: ToolTier.PRO,
      },
    });

    const existingSession = await prisma.sageChatSession.findFirst({
      where: {
        toolSession: {
          deletedAt: null,
          uploadedDocumentId: context.document.id,
          userId: user.id,
        },
      },
      orderBy: { updatedAt: "desc" },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          select: { citations: true, content: true, id: true, role: true },
        },
        toolSession: { select: { id: true, title: true } },
      },
    });

    const session =
      existingSession ??
      (await prisma.sageChatSession.create({
        data: {
          documentTitle: context.resource.title,
          pageCount: context.resource.pageCount,
          expiresAt: await enforceSageRetentionAndGetExpiry(user.id),
          toolSession: {
            create: {
              input: {
                resource: {
                  fileName: context.resource.fileName,
                  fileUrl: context.resource.fileUrl,
                  id: context.resource.id,
                  mimeType: context.resource.mimeType,
                  pageCount: context.resource.pageCount,
                  sizeBytes: context.resource.sizeBytes,
                  thumbnailUrl: context.resource.thumbnailUrl,
                  title: context.resource.title,
                  type: context.resource.type,
                },
              },
              isSaved: true,
              status: ToolSessionStatus.RUNNING,
              title: context.resource.title,
              toolId: tool.id,
              uploadedDocumentId: context.document.id,
              userId: user.id,
            },
          },
        },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
            select: { citations: true, content: true, id: true, role: true },
          },
          toolSession: { select: { id: true, title: true } },
        },
      }));

    return NextResponse.json(
      {
        document: context.document,
        messages: session.messages.map((message, index) => ({
          attachment: index === 0 && message.role === ChatRole.USER
            ? {
                category: context.resource.type,
                fileUrl: context.resource.fileUrl,
                id: context.resource.id,
                mimeType: context.resource.mimeType,
                pages: context.resource.pageCount ? `${context.resource.pageCount} pages` : undefined,
                size: formatBytes(context.resource.sizeBytes),
                thumbnailUri: context.resource.thumbnailUrl,
                title: context.resource.title,
              }
            : null,
          id: message.id,
          citations: Array.isArray(message.citations) ? message.citations : [],
          role: toClientRole(message.role),
          text: message.content,
        })),
        resource: context.resource,
        session: {
          id: session.id,
          title: session.toolSession.title ?? context.resource.title,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Could not start Sage for this resource.",
      },
      { status: 400 },
    );
  }
}
