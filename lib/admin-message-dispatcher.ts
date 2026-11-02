import {
  AdminMessageAudience,
  AdminMessageChannel,
  AdminMessageRecipientStatus,
  AdminMessageStatus,
  StudentStatus,
  UpdateType,
  UserRole,
  UserStatus,
  type AdminMessage,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { enqueueAdminMessage } from "@/lib/admin-message-jobs";
import { sendAdminMessageEmail } from "@/lib/email/send-admin-message-email";
import { sendPushNotificationToUser } from "@/lib/mobile-push-notifications";
import { createStudentNotification } from "@/lib/student-notification-delivery";

type DispatchResult = {
  delivered: number;
  emailFailed: number;
  emailSent: number;
  failed: number;
  messagesProcessed: number;
  pushFailed: number;
  pushSent: number;
  recipientsCreated: number;
  skipped: number;
};

type DispatchOptions = {
  messageId?: string;
  messageLimit?: number;
  recipientBatchSize?: number;
};

type AudienceMeta = {
  departmentId?: string;
  facultyId?: string;
  levelId?: string;
  selectedStudentIds?: string[];
  universityId?: string;
};

type ResolvedRecipient = {
  email: string;
  name: string;
  userId: string | null;
};

const defaultResult: DispatchResult = {
  delivered: 0,
  emailFailed: 0,
  emailSent: 0,
  failed: 0,
  messagesProcessed: 0,
  pushFailed: 0,
  pushSent: 0,
  recipientsCreated: 0,
  skipped: 0,
};

function mergeResult(current: DispatchResult, next: Partial<DispatchResult>) {
  Object.entries(next).forEach(([key, value]) => {
    current[key as keyof DispatchResult] += value ?? 0;
  });
}

function parseAudienceMeta(value: Prisma.JsonValue | null): AudienceMeta {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const record = value as Record<string, unknown>;

  return {
    departmentId:
      typeof record.departmentId === "string" ? record.departmentId : undefined,
    facultyId: typeof record.facultyId === "string" ? record.facultyId : undefined,
    levelId: typeof record.levelId === "string" ? record.levelId : undefined,
    selectedStudentIds: Array.isArray(record.selectedStudentIds)
      ? record.selectedStudentIds.filter(
          (item): item is string => typeof item === "string",
        )
      : undefined,
    universityId:
      typeof record.universityId === "string" ? record.universityId : undefined,
  };
}

function formatName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
}) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email;
}

function mapMessageTypeToUpdateType(type: AdminMessage["type"]): UpdateType {
  if (type === "RESOURCE_UPDATE") {
    return UpdateType.RESOURCE;
  }

  if (type === "ACCOUNT_NOTICE" || type === "POLICY_SAFETY") {
    return UpdateType.SYSTEM;
  }

  if (type === "MAINTENANCE" || type === "NEW_FEATURE") {
    return UpdateType.SYSTEM;
  }

  return UpdateType.GENERAL;
}

function shouldSendInApp(channel: AdminMessageChannel) {
  return channel === AdminMessageChannel.IN_APP || channel === AdminMessageChannel.BOTH;
}

function shouldSendEmail(channel: AdminMessageChannel) {
  return channel === AdminMessageChannel.EMAIL || channel === AdminMessageChannel.BOTH;
}

function shouldSendPush(channel: AdminMessageChannel) {
  return channel === AdminMessageChannel.PUSH || channel === AdminMessageChannel.BOTH;
}

function studentWhereForMessage(message: AdminMessage): Prisma.UserWhereInput {
  const meta = parseAudienceMeta(message.audienceMeta);
  const base: Prisma.UserWhereInput = {
    deletedAt: null,
    role: UserRole.STUDENT,
    status: UserStatus.ACTIVE,
  };

  if (message.audience === AdminMessageAudience.RESOURCE_UPLOADERS) {
    return {
      ...base,
      authoredResources: { some: { deletedAt: null } },
    };
  }

  if (message.audience === AdminMessageAudience.SPECIFIC_STUDENTS) {
    return {
      ...base,
      id: { in: meta.selectedStudentIds ?? [] },
    };
  }

  if (message.audience === AdminMessageAudience.UNIVERSITY) {
    return {
      ...base,
      studentProfile: {
        status: StudentStatus.ACTIVE,
        universityId: meta.universityId,
      },
    };
  }

  if (message.audience === AdminMessageAudience.FACULTY) {
    return {
      ...base,
      studentProfile: {
        facultyId: meta.facultyId,
        status: StudentStatus.ACTIVE,
      },
    };
  }

  if (message.audience === AdminMessageAudience.DEPARTMENT) {
    return {
      ...base,
      studentProfile: {
        departmentId: meta.departmentId,
        status: StudentStatus.ACTIVE,
      },
    };
  }

  if (message.audience === AdminMessageAudience.LEVEL) {
    return {
      ...base,
      studentProfile: {
        levelId: meta.levelId,
        status: StudentStatus.ACTIVE,
      },
    };
  }

  return base;
}

async function getWaitlistRecipients(): Promise<ResolvedRecipient[]> {
  try {
    const signups = await prisma.waitlistSignup.findMany({
      where: { newsletterOptIn: true },
      orderBy: { createdAt: "asc" },
      select: { email: true },
    });

    return signups.flatMap((signup): ResolvedRecipient[] => {
      if (typeof signup.email !== "string" || !signup.email.trim()) {
        return [];
      }

      const email = signup.email.trim();

      return [{ email, name: email, userId: null }];
    });
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Could not resolve waitlist recipients: ${error.message}`
        : "Could not resolve waitlist recipients.",
    );
  }
}

async function getStudentRecipients(message: AdminMessage): Promise<ResolvedRecipient[]> {
  const users = await prisma.user.findMany({
    where: studentWhereForMessage(message),
    orderBy: { createdAt: "asc" },
    select: {
      email: true,
      firstName: true,
      id: true,
      lastName: true,
    },
  });

  return users.map((user) => ({
    email: user.email,
    name: formatName(user),
    userId: user.id,
  }));
}

async function resolveRecipients(message: AdminMessage) {
  if (message.audience === AdminMessageAudience.WAITLIST) {
    return getWaitlistRecipients();
  }

  return getStudentRecipients(message);
}

async function ensureRecipientRows(message: AdminMessage) {
  const existingCount = await prisma.adminMessageRecipient.count({
    where: { messageId: message.id },
  });

  if (existingCount > 0) {
    return { count: existingCount, created: 0 };
  }

  const recipients = await resolveRecipients(message);

  if (recipients.length === 0) {
    return { count: 0, created: 0 };
  }

  const created = await prisma.adminMessageRecipient.createMany({
    data: recipients.map((recipient) => ({
      messageId: message.id,
      recipientEmail: recipient.email,
      recipientUserId: recipient.userId,
    })),
    skipDuplicates: true,
  });

  await prisma.adminMessage.update({
    data: {
      estimatedRecipientCount: recipients.length,
    },
    where: { id: message.id },
  });

  return { count: recipients.length, created: created.count };
}

async function deliverRecipient({
  message,
  recipient,
}: {
  message: AdminMessage;
  recipient: {
    id: string;
    deliveredAt: Date | null;
    emailSentAt: Date | null;
    pushSentAt: Date | null;
    recipientEmail: string | null;
    recipientUserId: string | null;
  };
}) {
  const result = { ...defaultResult };
  const failures: string[] = [];
  let deliveredAt = recipient.deliveredAt;
  let emailSentAt = recipient.emailSentAt;
  let pushSentAt = recipient.pushSentAt;

  if (shouldSendInApp(message.channel) && recipient.recipientUserId && !deliveredAt) {
    try {
      // A previous attempt may have created the notification before its worker stopped.
      const existing = await prisma.notification.findFirst({
        where: {
          userId: recipient.recipientUserId,
          metadata: { path: ["adminMessageId"], equals: message.id },
        },
        select: { id: true },
      });
      if (!existing) {
        await createStudentNotification({
          actionUrl: message.actionUrl ?? undefined,
          body: message.body,
          metadata: { adminMessageId: message.id },
          title: message.title,
          type: mapMessageTypeToUpdateType(message.type),
          userId: recipient.recipientUserId,
          pushEnabled: false,
        });
      }
      deliveredAt = new Date();
      await prisma.adminMessageRecipient.update({
        where: { id: recipient.id }, data: { deliveredAt },
      });
      result.delivered = 1;
    } catch (error) {
      failures.push(error instanceof Error ? error.message : "In-app delivery failed.");
    }
  }

  if (shouldSendPush(message.channel) && recipient.recipientUserId && !pushSentAt) {
    try {
      await prisma.adminMessageRecipient.update({
        where: { id: recipient.id }, data: { pushQueuedAt: new Date() },
      });
      const push = await sendPushNotificationToUser({
        actionUrl: message.actionUrl,
        body: message.body,
        data: { adminMessageId: message.id, type: mapMessageTypeToUpdateType(message.type) },
        title: message.title,
        userId: recipient.recipientUserId,
      });
      if (push.sent === 0) throw new Error("No push notification was sent (no reachable device or provider failure).");
      pushSentAt = new Date();
      await prisma.adminMessageRecipient.update({
        where: { id: recipient.id }, data: { pushSentAt, pushFailedAt: null },
      });
      result.pushSent = 1;
    } catch (error) {
      await prisma.adminMessageRecipient.update({
        where: { id: recipient.id }, data: { pushFailedAt: new Date() },
      });
      failures.push(error instanceof Error ? error.message : "Push delivery failed.");
      result.pushFailed = 1;
    }
  }

  if (shouldSendEmail(message.channel) && !emailSentAt) {
    try {
      if (!recipient.recipientEmail) throw new Error("Recipient email is missing.");
      await prisma.adminMessageRecipient.update({
        where: { id: recipient.id }, data: { emailQueuedAt: new Date() },
      });
      await sendAdminMessageEmail({
        idempotencyKey: `admin-message/${recipient.id}`,
        actionUrl: message.actionUrl,
        body: message.body,
        recipientEmail: recipient.recipientEmail,
        title: message.title,
        type: message.type,
      });
      emailSentAt = new Date();
      await prisma.adminMessageRecipient.update({
        where: { id: recipient.id }, data: { emailSentAt, emailFailedAt: null },
      });
      result.emailSent = 1;
    } catch (error) {
      await prisma.adminMessageRecipient.update({
        where: { id: recipient.id }, data: { emailFailedAt: new Date() },
      });
      failures.push(error instanceof Error ? error.message : "Email delivery failed.");
      result.emailFailed = 1;
    }
    // Keep bulk traffic below the provider's default per-second allowance.
    await new Promise((resolve) => setTimeout(resolve, 600));
  }

  const failed = failures.length > 0 || (!deliveredAt && !emailSentAt && !pushSentAt);
  await prisma.adminMessageRecipient.update({
    where: { id: recipient.id },
    data: {
      failureReason: failed ? failures.join(" ") || "No available delivery channel." : null,
      status: failed ? AdminMessageRecipientStatus.FAILED
        : emailSentAt ? AdminMessageRecipientStatus.EMAIL_SENT
          : AdminMessageRecipientStatus.DELIVERED,
    },
  });
  result.failed = failed ? 1 : 0;
  return result;
}
async function refreshMessageCounters(messageId: string) {
  const [
    deliveredCount,
    readCount,
    emailSentCount,
    emailFailedCount,
    pushSentCount,
    pushFailedCount,
    failedCount,
  ] =
    await Promise.all([
      prisma.adminMessageRecipient.count({
        where: { deliveredAt: { not: null }, messageId },
      }),
      prisma.adminMessageRecipient.count({
        where: { messageId, readAt: { not: null } },
      }),
      prisma.adminMessageRecipient.count({
        where: { emailSentAt: { not: null }, messageId },
      }),
      prisma.adminMessageRecipient.count({
        where: { emailFailedAt: { not: null }, messageId },
      }),
      prisma.adminMessageRecipient.count({
        where: { messageId, pushSentAt: { not: null } },
      }),
      prisma.adminMessageRecipient.count({
        where: { messageId, pushFailedAt: { not: null } },
      }),
      prisma.adminMessageRecipient.count({
        where: {
          messageId,
          status: {
            in: [
              AdminMessageRecipientStatus.FAILED,
              AdminMessageRecipientStatus.SKIPPED,
            ],
          },
        },
      }),
    ]);
  const totalRecipients = await prisma.adminMessageRecipient.count({
    where: { messageId },
  });
  const completedRecipients = await prisma.adminMessageRecipient.count({
    where: {
      messageId,
      status: {
        in: [
          AdminMessageRecipientStatus.DELIVERED,
          AdminMessageRecipientStatus.READ,
          AdminMessageRecipientStatus.EMAIL_SENT,
          AdminMessageRecipientStatus.FAILED,
          AdminMessageRecipientStatus.SKIPPED,
        ],
      },
    },
  });
  const finalStatus =
    totalRecipients > 0 && completedRecipients >= totalRecipients
      ? failedCount > 0
        ? AdminMessageStatus.FAILED
        : AdminMessageStatus.SENT
      : AdminMessageStatus.QUEUED;

  await prisma.adminMessage.update({
    data: {
      deliveredCount,
      emailFailedCount,
      emailSentCount,
      failedAt: finalStatus === AdminMessageStatus.FAILED ? new Date() : null,
      failureReason: failedCount > 0 ? `${failedCount} recipient(s) failed or skipped. See delivery report.` : null,
      pushFailedCount,
      pushSentCount,
      readCount,
      sentAt: finalStatus === AdminMessageStatus.SENT ? new Date() : null,
      status: finalStatus,
    },
    where: { id: messageId },
  });
  return finalStatus;
}

async function processMessage(
  message: AdminMessage,
  recipientBatchSize: number,
  deadline: number,
): Promise<DispatchResult> {
  const result = { ...defaultResult };
  const locked = await prisma.adminMessage.updateMany({
    data: {
      sendingStartedAt: new Date(),
      status: AdminMessageStatus.SENDING,
    },
    where: {
      id: message.id,
      deletedAt: null,
      OR: [
        { status: AdminMessageStatus.QUEUED },
        { status: AdminMessageStatus.SCHEDULED, scheduledFor: { lte: new Date() } },
        { status: AdminMessageStatus.SENDING, sendingStartedAt: { lt: new Date(Date.now() - 15 * 60_000) } },
      ],
    },
  });

  if (locked.count === 0) {
    return result;
  }

  result.messagesProcessed = 1;

  try {
    const ensured = await ensureRecipientRows(message);
    result.recipientsCreated = ensured.created;

    if (ensured.count === 0) {
      await prisma.adminMessage.update({
        data: {
          failedAt: new Date(),
          failureReason: "No recipients matched this audience.",
          status: AdminMessageStatus.FAILED,
        },
        where: { id: message.id },
      });
      result.failed = 1;

      return result;
    }

    const recipients = await prisma.adminMessageRecipient.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        deliveredAt: true,
        emailSentAt: true,
        pushSentAt: true,
        recipientEmail: true,
        recipientUserId: true,
      },
      take: recipientBatchSize,
      where: {
        messageId: message.id,
        status: AdminMessageRecipientStatus.PENDING,
      },
    });

    for (const recipient of recipients) {
      if (Date.now() >= deadline) break;
      try {
        mergeResult(result, await deliverRecipient({ message, recipient }));
      } catch (error) {
        await prisma.adminMessageRecipient.update({
          data: {
            failureReason:
              error instanceof Error ? error.message : "Delivery failed.",
            status: AdminMessageRecipientStatus.FAILED,
          },
          where: { id: recipient.id },
        });
        mergeResult(result, {
          failed: 1,
        });
      }
    }

    const status = await refreshMessageCounters(message.id);
    if (status === AdminMessageStatus.QUEUED) {
      const queued = await enqueueAdminMessage(message.id);
      if (!queued.queued) {
        await prisma.adminMessage.update({ where: { id: message.id }, data: { failureReason: queued.reason } });
      }
    }

    return result;
  } catch (error) {
    await prisma.adminMessage.update({
      data: {
        failedAt: new Date(),
        failureReason: error instanceof Error ? error.message : "Dispatch failed.",
        status: AdminMessageStatus.FAILED,
      },
      where: { id: message.id },
    });

    result.failed += 1;

    return result;
  }
}

export async function dispatchDueAdminMessages({
  messageId,
  messageLimit = 5,
  recipientBatchSize = 20,
}: DispatchOptions = {}): Promise<DispatchResult> {
  const result = { ...defaultResult };
  const now = new Date();
  const deadline = Date.now() + 35_000;
  const messages = await prisma.adminMessage.findMany({
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "asc" }],
    take: Number.isFinite(messageLimit) ? Math.max(1, Math.min(5, messageLimit)) : 5,
    where: {
      deletedAt: null,
      ...(messageId ? { id: messageId } : {}),
      OR: [
        { status: AdminMessageStatus.QUEUED },
        { status: AdminMessageStatus.SENDING, sendingStartedAt: { lt: new Date(Date.now() - 15 * 60_000) } },
        {
          scheduledFor: { lte: now },
          status: AdminMessageStatus.SCHEDULED,
        },
      ],
    },
  });

  for (const message of messages) {
    if (Date.now() >= deadline) break;
    mergeResult(
      result,
      await processMessage(message, Number.isFinite(recipientBatchSize) ? Math.max(1, Math.min(50, recipientBatchSize)) : 20, deadline),
    );
  }

  return result;
}
