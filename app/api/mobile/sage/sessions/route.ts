import { NextResponse } from "next/server";
import { ChatRole, ToolKey } from "@/app/generated/prisma/client";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { getHistoryTitle, sanitizeSageHistoryText } from "@/lib/sage-chat-title";
import { deleteExpiredSageSessionsForUser, notExpiredSageChatFilter } from "@/lib/sage-retention";

const PAGE_SIZE = 30;

/**
 * Lists the caller's Sage conversations (general and resource-linked alike),
 * newest first — backs the history drawer. Resource info is resolved via a
 * reverse lookup from `uploadedDocumentId` to its primary resource file
 * (`sortOrder: 0`), the same matching Modal/pdf-service uses when saving a
 * document's thumbnail — there's no direct UploadedDocument -> Resource
 * relation to select through.
 */
export async function GET(request: Request) {
  try {
    const { user, errorResponse } = await requireMobileStudentUser(request);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor");
    const limit = Math.min(parseInt(searchParams.get("limit") || String(PAGE_SIZE), 10) || PAGE_SIZE, 50);

    // Free-tier retention: sweep this user's expired conversations before
    // listing, then filter defensively too (belt-and-suspenders against any
    // race between the sweep and this query, and correct for paid users who
    // skip the sweep's writes but still pass expiresAt: null trivially).
    await deleteExpiredSageSessionsForUser(user.id);

    const rows = await prisma.sageChatSession.findMany({
      where: {
        messages: { some: { role: ChatRole.ASSISTANT } },
        toolSession: { userId: user.id, deletedAt: null, tool: { key: ToolKey.SAGE } },
        ...notExpiredSageChatFilter(),
      },
      include: {
        toolSession: { select: { title: true, uploadedDocumentId: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1, select: { content: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const sessionIds = page.map((session) => session.id);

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

    const documentIds = page
      .map((session) => session.toolSession.uploadedDocumentId)
      .filter((id): id is string => Boolean(id));

    const resources = documentIds.length > 0
      ? await prisma.resource.findMany({
          where: { files: { some: { uploadedDocumentId: { in: documentIds }, sortOrder: 0 } } },
          select: {
            id: true,
            title: true,
            thumbnailUrl: true,
            files: { where: { sortOrder: 0 }, select: { uploadedDocumentId: true }, take: 1 },
          },
        })
      : [];
    const resourceByDocumentId = new Map(
      resources
        .filter((r) => r.files[0]?.uploadedDocumentId)
        .map((r) => [r.files[0].uploadedDocumentId as string, { id: r.id, title: r.title, thumbnailUrl: r.thumbnailUrl }])
    );

    const sessions = page.map((session) => {
      const lastMessage = session.messages[0]?.content ?? null;
      const title = getHistoryTitle({
        firstUserMessage: firstUserMessageBySessionId.get(session.id),
        lastMessage,
        title: session.toolSession.title,
      });
      const resource = session.toolSession.uploadedDocumentId
        ? resourceByDocumentId.get(session.toolSession.uploadedDocumentId) ?? null
        : null;

      return {
        id: session.id,
        title,
        isGeneral: !session.toolSession.uploadedDocumentId,
        resource,
        lastMessage: sanitizeSageHistoryText(lastMessage),
        updatedAt: session.updatedAt.toISOString(),
      };
    });

    return NextResponse.json(
      { sessions, nextCursor: hasMore ? page[page.length - 1].id : null },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error: unknown) {
    console.error("[mobile-sage-sessions-list]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
