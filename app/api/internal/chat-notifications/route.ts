import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { UpdateType } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { createStudentNotification } from "@/lib/student-notification-delivery";
export async function POST(request: Request) {
  const secret = process.env.CONVEX_NOTIFICATION_SECRET;
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + (secret ?? ""));
  if (!secret || actual.length !== expected.length || !timingSafeEqual(actual, expected)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await request.json().catch(() => null);
  if (!data || typeof data.messageId !== "string" || typeof data.conversationId !== "string" || typeof data.senderUserId !== "string" || typeof data.body !== "string" || !Array.isArray(data.recipients) || !data.recipients.every((id: unknown) => typeof id === "string")) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  const actor = await prisma.user.findUnique({ where: { id: data.senderUserId }, select: { firstName: true, lastName: true, username: true, imageUrl: true } });
  if (!actor) return NextResponse.json({ success: true });
  const name = [actor.firstName, actor.lastName].filter(Boolean).join(" ") || actor.username || "New message";
  const recipients = await prisma.user.findMany({ where: { id: { in: data.recipients.filter((id: string) => id !== data.senderUserId) }, status: "ACTIVE", deletedAt: null }, select: { id: true } });
  for (const recipient of recipients) {
    const existing = await prisma.notification.findFirst({ where: { userId: recipient.id, metadata: { path: ["messageId"], equals: data.messageId } }, select: { id: true } });
    if (existing) continue;
    await createStudentNotification({ userId: recipient.id, actorUserId: data.senderUserId, title: name, body: data.body.slice(0, 160), type: UpdateType.GENERAL, actionUrl: "studoramobile://chat/" + encodeURIComponent(data.conversationId), profileImageUrl: actor.imageUrl, metadata: { event: "chat_message", conversationId: data.conversationId, messageId: data.messageId } });
  }
  return NextResponse.json({ success: true });
}
