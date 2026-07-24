import { NextResponse } from "next/server";

import { requireCurrentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await requireCurrentUser();
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Math.max(parseInt(searchParams.get("limit") ?? "30", 10), 1), 50);

  try {
    const pdfSessions = await prisma.pdfChatSession.findMany({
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

    const sessions = pdfSessions.map((s) => ({
      id: s.id,
      title: s.toolSession.title ?? "Study Chat",
      isGeneral: !s.toolSession.uploadedDocumentId,
      lastMessage: s.messages[0]?.content ?? null,
      updatedAt: s.updatedAt.toISOString(),
    }));

    return NextResponse.json({ sessions }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json(
      { error: "Could not fetch Sage chat history." },
      { status: 500 },
    );
  }
}
