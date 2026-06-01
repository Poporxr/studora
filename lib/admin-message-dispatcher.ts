import { getSupabaseAdmin } from "@/lib/supabase/admin";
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
import { sendAdminMessageEmail } from "@/lib/email/send-admin-message-email";
import { createStudentNotification } from "@/lib/student-notification-delivery";

type DispatchResult = {
  delivered: number;
  emailFailed: number;
  emailSent: number;
  failed: number;
  messagesProcessed: number;
  recipientsCreated: number;
  skipped: number;
};

type DispatchOptions = {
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
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("waitlist_signups")
      .select("email")
      .not("email", "is", null)
      .limit(5000);

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []).flatMap((signup): ResolvedRecipient[] => {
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
    take: 10000,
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
    recipientEmail: string | null;
    recipientUserId: string | null;
  };
}) {
  const now = new Date();
  const needsInApp = shouldSendInApp(message.channel);
  const needsEmail = shouldSendEmail(message.channel);
  let deliveredAt: Date | undefined;
  let emailSentAt: Date | undefined;

  if (needsInApp && recipient.recipientUserId) {
    await createStudentNotification({
      actionUrl: message.actionUrl ?? undefined,
      body: message.body,
      metadata: {
        adminMessageId: message.id,
      },
      title: message.title,
      type: mapMessageTypeToUpdateType(message.type),
      userId: recipient.recipientUserId,
    });
    deliveredAt = now;
  }

  if (needsEmail) {
    if (!recipient.recipientEmail) {
      await prisma.adminMessageRecipient.update({
        data: {
          failureReason: "Recipient email is missing.",
          status: AdminMessageRecipientStatus.SKIPPED,
        },
        where: { id: recipient.id },
      });

      return { skipped: 1 };
    }

    await prisma.adminMessageRecipient.update({
      data: { emailQueuedAt: now },
      where: { id: recipient.id },
    });

    await sendAdminMessageEmail({
      actionUrl: message.actionUrl,
      body: message.body,
      recipientEmail: recipient.recipientEmail,
      title: message.title,
      type: message.type,
    });
    emailSentAt = new Date();
  }

  await prisma.adminMessageRecipient.update({
    data: {
      deliveredAt,
      emailSentAt,
      status: emailSentAt
        ? AdminMessageRecipientStatus.EMAIL_SENT
        : AdminMessageRecipientStatus.DELIVERED,
    },
    where: { id: recipient.id },
  });

  return {
    delivered: deliveredAt ? 1 : 0,
    emailSent: emailSentAt ? 1 : 0,
  };
}

async function refreshMessageCounters(messageId: string) {
  const [deliveredCount, readCount, emailSentCount, emailFailedCount, failedCount] =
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
          AdminMessageRecipientStatus.EMAIL_SENT,
          AdminMessageRecipientStatus.FAILED,
          AdminMessageRecipientStatus.SKIPPED,
        ],
      },
    },
  });
  const finalStatus =
    totalRecipients > 0 && completedRecipients >= totalRecipients
      ? failedCount >= totalRecipients
        ? AdminMessageStatus.FAILED
        : AdminMessageStatus.SENT
      : AdminMessageStatus.SENDING;

  await prisma.adminMessage.update({
    data: {
      deliveredCount,
      emailFailedCount,
      emailSentCount,
      failedAt: finalStatus === AdminMessageStatus.FAILED ? new Date() : undefined,
      readCount,
      sentAt: finalStatus === AdminMessageStatus.SENT ? new Date() : undefined,
      status: finalStatus,
    },
    where: { id: messageId },
  });
}

async function processMessage(
  message: AdminMessage,
  recipientBatchSize: number,
): Promise<DispatchResult> {
  const result = { ...defaultResult };
  const locked = await prisma.adminMessage.updateMany({
    data: {
      sendingStartedAt: new Date(),
      status: AdminMessageStatus.SENDING,
    },
    where: {
      id: message.id,
      status: { in: [AdminMessageStatus.QUEUED, AdminMessageStatus.SCHEDULED] },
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
      try {
        mergeResult(result, await deliverRecipient({ message, recipient }));
      } catch (error) {
        await prisma.adminMessageRecipient.update({
          data: {
            emailFailedAt: shouldSendEmail(message.channel) ? new Date() : undefined,
            failureReason:
              error instanceof Error ? error.message : "Delivery failed.",
            status: AdminMessageRecipientStatus.FAILED,
          },
          where: { id: recipient.id },
        });
        mergeResult(result, {
          emailFailed: shouldSendEmail(message.channel) ? 1 : 0,
          failed: 1,
        });
      }
    }

    await refreshMessageCounters(message.id);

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
  messageLimit = 5,
  recipientBatchSize = 100,
}: DispatchOptions = {}): Promise<DispatchResult> {
  const result = { ...defaultResult };
  const now = new Date();
  const messages = await prisma.adminMessage.findMany({
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "asc" }],
    take: messageLimit,
    where: {
      deletedAt: null,
      OR: [
        { status: AdminMessageStatus.QUEUED },
        {
          scheduledFor: { lte: now },
          status: AdminMessageStatus.SCHEDULED,
        },
      ],
    },
  });

  for (const message of messages) {
    mergeResult(
      result,
      await processMessage(message, recipientBatchSize),
    );
  }

  return result;
}
