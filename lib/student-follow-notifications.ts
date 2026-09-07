import { UpdateType } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { createStudentNotification } from "@/lib/student-notification-delivery";
export async function notifyNewFollower(actorId: string, recipientId: string) {
  try {
    if (actorId === recipientId) return;
    const actor = await prisma.user.findUnique({ where: { id: actorId }, select: { firstName: true, lastName: true, username: true, imageUrl: true } });
    if (!actor) return;
    const recent = await prisma.notification.findFirst({ where: { userId: recipientId, actorUserId: actorId, createdAt: { gte: new Date(Date.now() - 86_400_000) }, metadata: { path: ["event"], equals: "follow" } }, select: { id: true } });
    if (recent) return;
    const name = [actor.firstName, actor.lastName].filter(Boolean).join(" ") || actor.username || "Someone";
    const profileUrl = "/student/user-profile/" + actorId;
    await createStudentNotification({ userId: recipientId, actorUserId: actorId, title: name + " followed you", type: UpdateType.GENERAL, actionUrl: profileUrl, profileUrl, profileImageUrl: actor.imageUrl, metadata: { event: "follow", actorId } });
  } catch (error) { console.error("[follow-notification]", error); }
}
