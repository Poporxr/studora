import { NextResponse } from "next/server";

import { ChatRole } from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function toClientRole(role: ChatRole) {
  return role === ChatRole.USER ? "user" : "ai";
}

function getInputResource(input: unknown) {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }

  const resource = (input as Record<string, unknown>).resource;

  if (typeof resource !== "object" || resource === null || Array.isArray(resource)) {
    return null;
  }

  return resource as Record<string, unknown>;
}

function getString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:pdf-chat-session-load:${user.id}`,
    limit: 120,
    message: "Too many PDF chat session requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const { sessionId } = await params;
  const session = await prisma.pdfChatSession.findFirst({
    where: {
      id: sessionId,
      toolSession: {
        deletedAt: null,
        userId: user.id,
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
          input: true,
          title: true,
          uploadedDocument: {
            select: {
              fileName: true,
              id: true,
            },
          },
          uploadedDocumentId: true,
        },
      },
    },
  });

  if (!session) {
    return NextResponse.json(
      { error: "PDF chat session was not found." },
      { status: 404 },
    );
  }

  const resource = getInputResource(session.toolSession.input);
  const title =
    session.toolSession.title ||
    session.documentTitle ||
    getString(resource?.title, "PDF chat");
  const fileName =
    session.toolSession.uploadedDocument?.fileName ||
    getString(resource?.fileName, "Prepared PDF");

  return NextResponse.json(
    {
      messages: session.messages.map((message) => ({
        id: message.id,
        role: toClientRole(message.role),
        text: message.content,
      })),
      resource: {
        fileName,
        id: getString(resource?.id, ""),
        title,
      },
      session: {
        id: session.id,
        title,
      },
    },
    {
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
