import { NextResponse } from "next/server";

import { ChatRole } from "@/app/generated/prisma/client";
import { requireCurrentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { getHistoryTitle, sanitizeSageHistoryText } from "@/lib/sage-chat-title";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await requireCurrentUser();
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Math.max(parseInt(searchParams.get("limit") ?? "30", 10), 1), 50);

  try {
    const sageSessions = await prisma.sageChatSession.findMany({
      where: {
        toolSession: {
          userId: user.id,
          deletedAt: null,
        },
      },
      orderBy: { updatedAt: "desc" },
      take: limit,
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { content: true },
        },
        toolSession: {
          select: {
            title: true,
            uploadedDocumentId: true,
          },
        },
      },
    });
    const sessionIds = sageSessions.map((session) => session.id);
    const firstUserMessages = sessionIds.length > 0
      ? await prisma.sageChatMessage.findMany({
          orderBy: { createdAt: "asc" },
          select: { content: true, sageChatSessionId: true },
          where: { sageChatSessionId: { in: sessionIds }, role: ChatRole.USER },
        })
      : [];
    const firstUserMessageBySessionId = new Map<string, string>();
    for (const message of firstUserMessages) {
      if (!firstUserMessageBySessionId.has(message.sageChatSessionId)) {
        firstUserMessageBySessionId.set(message.sageChatSessionId, message.content);
      }
    }

    const sessions = sageSessions.map((s) => ({
      id: s.id,
      title: getHistoryTitle({
        firstUserMessage: firstUserMessageBySessionId.get(s.id),
        lastMessage: s.messages[0]?.content ?? null,
        title: s.toolSession.title,
      }),
      isGeneral: !s.toolSession.uploadedDocumentId,
      lastMessage: sanitizeSageHistoryText(s.messages[0]?.content ?? null),
      updatedAt: s.updatedAt.toISOString(),
    }));

    return NextResponse.json({ sessions }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json(
      { error: "Could not fetch Sage chat history." },
      { status: 500 },
    );
  }
}
