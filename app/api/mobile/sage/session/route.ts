import { NextResponse } from "next/server";
import { z } from "zod";

import { ChatRole, ToolKey, ToolSessionStatus, ToolTier } from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { enforceSageRetentionAndGetExpiry } from "@/lib/sage-retention";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  sessionId: z.string().uuid().optional(),
});

function toClientRole(role: ChatRole) {
  return role === ChatRole.USER ? "user" : "ai";
}

const sessionInclude = {
  messages: {
    orderBy: { createdAt: "asc" as const },
    select: { citations: true, content: true, id: true, role: true },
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

/**
 * Starts a general (no-document) Sage conversation, or resumes a specific
 * prior one by id. Deliberately different shape from the resource-linked
 * session route (`resources/[resourceId]/sage/session`): that one always
 * finds-or-creates the single session for a given document, but general
 * chat is multi-conversation (like any assistant) — a POST with no
 * `sessionId` always starts a fresh thread rather than resuming one.
 */
export async function POST(request: Request) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;

  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:mobile-sage-session:${user.id}`,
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
    if (payload.data.sessionId) {
      const existing = await prisma.sageChatSession.findFirst({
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
          messages: existing.messages.map((m) => ({
            id: m.id,
            citations: Array.isArray(m.citations) ? m.citations : [],
            role: toClientRole(m.role),
            text: m.content,
          })),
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

    const expiresAt = await enforceSageRetentionAndGetExpiry(user.id);

    const session = await prisma.sageChatSession.create({
      data: {
        expiresAt,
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
      { error: error instanceof Error ? error.message : "Could not start Sage." },
      { status: 400 },
    );
  }
}
