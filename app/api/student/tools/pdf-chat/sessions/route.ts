import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ChatRole,
  ToolKey,
  ToolSessionStatus,
  ToolTier,
} from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { enforceSageRetentionAndGetExpiry } from "@/lib/sage-retention";
import { checkSageFeatureAccess } from "@/lib/student-tool-access";
import { resolveResourceAiContext } from "@/lib/student-resource-ai-context";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  resourceId: z.string().uuid(),
  uploadedDocumentId: z.string().uuid().optional(),
});

function toClientRole(role: ChatRole) {
  return role === ChatRole.USER ? "user" : "ai";
}

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:pdf-chat-session:${user.id}`,
    limit: 60,
    message: "Too many PDF chat session requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const featureAccess = await checkSageFeatureAccess({ feature: "document", user });
  if (!featureAccess.allowed) {
    return NextResponse.json({ error: featureAccess.error }, { status: 403 });
  }

  const payload = requestSchema.safeParse(await request.json().catch(() => null));

  if (!payload.success) {
    return NextResponse.json(
      { error: "A valid resource is required for PDF chat." },
      { status: 400 },
    );
  }

  try {
    const context = await resolveResourceAiContext({
      includeContent: false,
      resourceId: payload.data.resourceId,
      toolId: "pdf-chat",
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
      where: { key: ToolKey.PDF_CHAT },
      update: { isEnabled: true },
      create: {
        key: ToolKey.PDF_CHAT,
        name: "PDF Chat",
        description: "Ask questions from prepared PDF resources.",
        tier: ToolTier.PRO,
      },
    });

    const existingSession = await prisma.pdfChatSession.findFirst({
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
          select: {
            content: true,
            id: true,
            role: true,
          },
        },
        toolSession: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    const session =
      existingSession ??
      (await prisma.pdfChatSession.create({
        data: {
          documentTitle: context.resource.title,
          pageCount: context.resource.pageCount,
          expiresAt: await enforceSageRetentionAndGetExpiry(user.id),
          toolSession: {
            create: {
              input: {
                resource: {
                  fileName: context.resource.fileName,
                  id: context.resource.id,
                  pageCount: context.resource.pageCount,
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
            select: {
              content: true,
              id: true,
              role: true,
            },
          },
          toolSession: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      }));

    return NextResponse.json(
      {
        document: context.document,
        messages: session.messages.map((message) => ({
          id: message.id,
          role: toClientRole(message.role),
          text: message.content,
        })),
        resource: context.resource,
        session: {
          id: session.id,
          title: session.toolSession.title ?? context.resource.title,
          toolSessionId: session.toolSession.id,
        },
      },
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not start PDF chat for this resource.",
      },
      { status: 400 },
    );
  }
}
