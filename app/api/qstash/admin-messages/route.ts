import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { dispatchDueAdminMessages } from "@/lib/admin-message-dispatcher";
import prisma from "@/lib/prisma";
import { z } from "zod";
import { enqueueAdminMessage } from "@/lib/admin-message-jobs";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = verifySignatureAppRouter(async (request: Request) => {
  const parsed = z.object({ messageId: z.string().uuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid message ID" }, { status: 400 });
  const message = await prisma.adminMessage.findFirst({ where: { id: parsed.data.messageId, deletedAt: null } });
  if (!message) return Response.json({ skipped: true });
  if (message.status === "SCHEDULED" && message.scheduledFor && message.scheduledFor > new Date()) {
    const queued = await enqueueAdminMessage(message.id, message.scheduledFor);
    return Response.json(queued, { status: queued.queued ? 200 : 503 });
  }
  const result = await dispatchDueAdminMessages({ messageId: message.id, messageLimit: 1 });
  if (!result.messagesProcessed && message.status === "SENDING") {
    return Response.json({ error: "Another worker is active" }, { status: 503 });
  }
  return Response.json(result);
});
