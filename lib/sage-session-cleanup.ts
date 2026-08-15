import { ChatRole } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export async function deleteSageSessionWithoutAnswer(sessionId: string, userId: string) {
  const session = await prisma.sageChatSession.findFirst({
    where: { id: sessionId, toolSession: { userId } },
    select: {
      toolSessionId: true,
      messages: { where: { role: ChatRole.ASSISTANT }, select: { id: true }, take: 1 },
    },
  });

  if (!session || session.messages.length > 0) return;
  await prisma.toolSession.deleteMany({ where: { id: session.toolSessionId } });
}
