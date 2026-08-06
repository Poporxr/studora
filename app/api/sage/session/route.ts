import { NextResponse } from "next/server";
import { z } from "zod";

import { ChatRole, ToolKey, ToolSessionStatus, ToolTier } from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireCurrentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  sessionId: z.string().uuid().optional(),
  resourceId: z.string().uuid().optional(),
});

function toClientRole(role: ChatRole) {
  return role === ChatRole.USER ? "user" : "ai";
}

const sessionInclude = {
  messages: {
    orderBy: { createdAt: "asc" as const },
    select: { content: true, id: true, role: true },
  },
  toolSession: { select: { id: true, input: true, title: true, uploadedDocumentId: true } },
};

function getTemporaryContextId(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const temporaryPdf = (input as Record<string, unknown>).temporaryPdf;
  if (!temporaryPdf || typeof temporaryPdf !== "object" || Array.isArray(temporaryPdf)) return null;
  const contextId = (temporaryPdf as Record<string, unknown>).contextId;
  return typeof contextId === "string" ? contextId : null;
}

export async function POST(request: Request) {
  const user = await requireCurrentUser();

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:web-sage-session:${user.id}`,
    limit: 60,
    message: "Too many Sage session requests. Try again shortly.",
    windowSeconds: 60,
  });
  if (limited) return limited;

  const payload = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!payload.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    // 1. Resume an existing general or document session by id
    if (payload.data.sessionId) {
      const existing = await prisma.pdfChatSession.findFirst({
        where: {
          id: payload.data.sessionId,
          toolSession: { deletedAt: null, userId: user.id },
        },
        include: sessionInclude,
      });

      if (!existing) {
        return NextResponse.json({ error: "Sage session was not found." }, { status: 404 });
      }

      return NextResponse.json(
        {
          messages: existing.messages.map((m) => ({ id: m.id, role: toClientRole(m.role), text: m.content })),
          session: {
            id: existing.id,
            title: existing.toolSession.title ?? "New chat",
            isGeneral: !existing.toolSession.uploadedDocumentId,
            temporaryContextId: getTemporaryContextId(existing.toolSession.input),
          },
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    // 2. Find or create a session linked to a specific Resource
    if (payload.data.resourceId) {
      const resource = await prisma.resource.findFirst({
        where: { id: payload.data.resourceId, deletedAt: null },
        select: {
          id: true,
          title: true,
          files: {
            where: { uploadedDocumentId: { not: null } },
            take: 1,
            select: { uploadedDocumentId: true, fileName: true },
          },
        },
      });

      if (!resource) {
        return NextResponse.json({ error: "Resource was not found." }, { status: 404 });
      }

      const uploadedDocId = resource.files[0]?.uploadedDocumentId ?? null;

      // Find existing chat session for this user & uploaded document
      let existingSession = uploadedDocId
        ? await prisma.pdfChatSession.findFirst({
            where: {
              toolSession: {
                deletedAt: null,
                userId: user.id,
                uploadedDocumentId: uploadedDocId,
              },
            },
            include: sessionInclude,
          })
        : null;

      if (!existingSession) {
        const tool = await prisma.tool.upsert({
          where: { key: ToolKey.PDF_CHAT },
          update: { isEnabled: true },
          create: {
            key: ToolKey.PDF_CHAT,
            name: "Sage",
            description: "Chat, get quizzed, or get a summary from prepared resources.",
            tier: ToolTier.PRO,
          },
        });

        existingSession = await prisma.pdfChatSession.create({
          data: {
            toolSession: {
              create: {
                input: { resourceId: resource.id },
                isSaved: true,
                status: ToolSessionStatus.RUNNING,
                title: resource.title,
                toolId: tool.id,
                userId: user.id,
                uploadedDocumentId: uploadedDocId,
              },
            },
          },
          include: sessionInclude,
        });
      }

      return NextResponse.json(
        {
          messages: existingSession.messages.map((m) => ({ id: m.id, role: toClientRole(m.role), text: m.content })),
          session: {
            id: existingSession.id,
            title: existingSession.toolSession.title ?? resource.title,
            isGeneral: !uploadedDocId,
            temporaryContextId: getTemporaryContextId(existingSession.toolSession.input),
          },
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    // 3. Start a fresh general (no-document) Sage session
    const tool = await prisma.tool.upsert({
      where: { key: ToolKey.PDF_CHAT },
      update: { isEnabled: true },
      create: {
        key: ToolKey.PDF_CHAT,
        name: "Sage",
        description: "Chat, get quizzed, or get a summary from prepared resources.",
        tier: ToolTier.PRO,
      },
    });

    const session = await prisma.pdfChatSession.create({
      data: {
        toolSession: {
          create: {
            input: {},
            isSaved: true,
            status: ToolSessionStatus.RUNNING,
            title: "New chat",
            toolId: tool.id,
            userId: user.id,
          },
        },
      },
      include: sessionInclude,
    });

    return NextResponse.json(
      {
        messages: [],
        session: { id: session.id, title: session.toolSession.title ?? "New chat", isGeneral: true, temporaryContextId: null },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not start Sage session." },
      { status: 400 },
    );
  }
}
