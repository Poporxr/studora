"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { dispatchDueAdminMessages } from "@/lib/admin-message-dispatcher";
import { getAdminEmailSetupIssue } from "@/lib/admin-email-config";
import { enqueueAdminMessage } from "@/lib/admin-message-jobs";
import { z } from "zod";
import {
  AdminMessageAudience,
  AdminMessageChannel,
  AdminMessageStatus,
  AdminMessageType,
  AuditAction,
  UserRole,
  UserStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

type CreateAdminMessageResult = {
  message: string;
  id: string;
};

const optionalUuidSchema = z.string().uuid().optional();

const adminMessageSchema = z
  .object({
    actionUrl: z.string().trim().max(240).optional(),
    audience: z.enum(AdminMessageAudience),
    body: z.string().trim().min(10).max(5000),
    channel: z.enum(AdminMessageChannel),
    departmentId: optionalUuidSchema,
    facultyId: optionalUuidSchema,
    levelId: optionalUuidSchema,
    scheduledFor: z.string().trim().optional(),
    selectedStudentIds: z.array(z.string().uuid()).max(500),
    submitIntent: z.enum(["draft", "queue", "schedule"]),
    title: z.string().trim().min(3).max(140),
    type: z.enum(AdminMessageType),
    universityId: optionalUuidSchema,
  })
  .superRefine((value, ctx) => {
    const audienceTargets: Record<AdminMessageAudience, keyof typeof value | null> = {
      [AdminMessageAudience.ALL_STUDENTS]: null,
      [AdminMessageAudience.RESOURCE_UPLOADERS]: null,
      [AdminMessageAudience.WAITLIST]: null,
      [AdminMessageAudience.UNIVERSITY]: "universityId",
      [AdminMessageAudience.FACULTY]: "facultyId",
      [AdminMessageAudience.DEPARTMENT]: "departmentId",
      [AdminMessageAudience.LEVEL]: "levelId",
      [AdminMessageAudience.SPECIFIC_STUDENTS]: "selectedStudentIds",
    };
    const targetKey = audienceTargets[value.audience];

    if (targetKey === "selectedStudentIds" && value.selectedStudentIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "Choose at least one student for a specific-student update.",
        path: ["selectedStudentIds"],
      });
    } else if (targetKey && targetKey !== "selectedStudentIds" && !value[targetKey]) {
      ctx.addIssue({
        code: "custom",
        message: "Choose an audience target before saving this update.",
        path: [targetKey],
      });
    }

    if (value.submitIntent === "schedule" && !value.scheduledFor) {
      ctx.addIssue({
        code: "custom",
        message: "Choose a delivery date and time for scheduled updates.",
        path: ["scheduledFor"],
      });
    } else if (value.submitIntent === "schedule" && value.scheduledFor) {
      const deliveryDate = new Date(value.scheduledFor);

      if (Number.isNaN(deliveryDate.getTime())) {
        ctx.addIssue({
          code: "custom",
          message: "Choose a valid delivery date and time.",
          path: ["scheduledFor"],
        });
      } else if (deliveryDate <= new Date()) {
        ctx.addIssue({
          code: "custom",
          message: "Scheduled updates must be set for a future time.",
          path: ["scheduledFor"],
        });
      }
    }

    if (
      value.audience === AdminMessageAudience.WAITLIST &&
      (value.channel === AdminMessageChannel.IN_APP ||
        value.channel === AdminMessageChannel.PUSH)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Waitlist updates need email delivery because waitlist signups may not have app accounts yet.",
        path: ["channel"],
      });
    }
  });

function getAllFormValues(formData: FormData, key: string) {
  return formData
    .getAll(key)
    .map((value) => (typeof value === "string" ? value : ""))
    .filter(Boolean);
}

function optionalString(formData: FormData, key: string) {
  const value = formData.get(key);

  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function sanitizeActionUrl(value?: string) {
  if (!value) return undefined;

  if (value.startsWith("/student/") || value.startsWith("https://")) {
    return value;
  }

  return undefined;
}

function scheduledDate(value?: string) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function getStatus(input: {
  scheduledFor: Date | null;
  submitIntent: "draft" | "queue" | "schedule";
}) {
  if (input.submitIntent === "draft") return AdminMessageStatus.DRAFT;
  if (input.submitIntent === "schedule") return AdminMessageStatus.SCHEDULED;

  return AdminMessageStatus.QUEUED;
}

function getAudienceMeta(values: z.infer<typeof adminMessageSchema>) {
  const meta = {
    departmentId: values.departmentId,
    facultyId: values.facultyId,
    levelId: values.levelId,
    selectedStudentIds: values.selectedStudentIds,
    universityId: values.universityId,
  };

  return Object.fromEntries(
    Object.entries(meta).filter(([, value]) =>
      Array.isArray(value) ? value.length > 0 : Boolean(value),
    ),
  ) as Prisma.InputJsonValue;
}

async function estimateRecipients(values: z.infer<typeof adminMessageSchema>) {
  const activeStudentWhere = {
    deletedAt: null,
    role: UserRole.STUDENT,
    status: UserStatus.ACTIVE,
  } satisfies Prisma.UserWhereInput;

  if (values.audience === AdminMessageAudience.ALL_STUDENTS) {
    return prisma.user.count({ where: activeStudentWhere });
  }

  if (values.audience === AdminMessageAudience.RESOURCE_UPLOADERS) {
    return prisma.user.count({
      where: {
        ...activeStudentWhere,
        authoredResources: { some: { deletedAt: null } },
      },
    });
  }

  if (values.audience === AdminMessageAudience.SPECIFIC_STUDENTS) {
    return prisma.user.count({
      where: {
        ...activeStudentWhere,
        id: { in: values.selectedStudentIds },
      },
    });
  }

  if (values.audience === AdminMessageAudience.WAITLIST) {
    return prisma.waitlistSignup.count({ where: { newsletterOptIn: true } });
  }

  return prisma.user.count({
    where: {
      ...activeStudentWhere,
      studentProfile: {
        ...(values.universityId ? { universityId: values.universityId } : {}),
        ...(values.facultyId ? { facultyId: values.facultyId } : {}),
        ...(values.departmentId ? { departmentId: values.departmentId } : {}),
        ...(values.levelId ? { levelId: values.levelId } : {}),
      },
    },
  });
}

export async function createAdminMessage(
  formData: FormData,
): Promise<CreateAdminMessageResult> {
  const admin = await requireAdminUser();
  const parsed = adminMessageSchema.safeParse({
    actionUrl: optionalString(formData, "actionUrl"),
    audience: formData.get("audience"),
    body: formData.get("body"),
    channel: formData.get("channel"),
    departmentId: optionalString(formData, "departmentId"),
    facultyId: optionalString(formData, "facultyId"),
    levelId: optionalString(formData, "levelId"),
    scheduledFor: optionalString(formData, "scheduledFor"),
    selectedStudentIds: getAllFormValues(formData, "selectedStudentIds"),
    submitIntent: formData.get("submitIntent"),
    title: formData.get("title"),
    type: formData.get("type"),
    universityId: optionalString(formData, "universityId"),
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid update details.");
  }

  const values = parsed.data;
  const sendAt = scheduledDate(values.scheduledFor);
  const status = getStatus({
    scheduledFor: sendAt,
    submitIntent: values.submitIntent,
  });
  const estimatedRecipientCount = await estimateRecipients(values);
  if (status !== AdminMessageStatus.DRAFT && estimatedRecipientCount === 0) {
    throw new Error("No eligible recipients matched this audience. Waitlist delivery includes only opted-in signups.");
  }
  if (status !== AdminMessageStatus.DRAFT && (values.channel === "EMAIL" || values.channel === "BOTH")) {
    const issue = getAdminEmailSetupIssue();
    if (issue) throw new Error(issue);
  }
  const now = new Date();

  const id = await prisma.$transaction(async (tx) => {
    const message = await tx.adminMessage.create({
      data: {
        actionUrl: sanitizeActionUrl(values.actionUrl),
        audience: values.audience,
        audienceMeta: getAudienceMeta(values),
        body: values.body,
        channel: values.channel,
        createdById: admin.id,
        estimatedRecipientCount,
        queuedAt: status === AdminMessageStatus.QUEUED ? now : null,
        scheduledFor: status === AdminMessageStatus.SCHEDULED ? sendAt : null,
        status,
        title: values.title,
        type: values.type,
        universityId: values.universityId,
      },
      select: { id: true },
    });

    await tx.auditLog.create({
      data: {
        action: AuditAction.CREATE,
        actorId: admin.id,
        after: {
          audience: values.audience,
          channel: values.channel,
          estimatedRecipientCount,
          status,
          type: values.type,
        },
        entityId: message.id,
        entityType: "AdminMessage",
      },
    });
    return message.id;
  });

  revalidatePath("/admin/updates");

  if (status === AdminMessageStatus.DRAFT) {
    return { id, message: "Update saved as a draft." };
  }

  if (status === AdminMessageStatus.SCHEDULED) {
    const queued = await enqueueAdminMessage(id, sendAt);
    if (!queued.queued) await prisma.adminMessage.update({ where: { id }, data: { failureReason: queued.reason } });
    return { id, message: queued.queued ? "Update scheduled with QStash." : queued.reason ?? "Saved for the daily scheduler." };
  }

  after(async () => { await dispatchDueAdminMessages({ messageId: id, messageLimit: 1 }); });
  return { id, message: "Update queued; the first delivery batch is starting." };
}

export async function manageAdminMessage(
  _previous: { message: string; error?: boolean; href?: string },
  formData: FormData,
): Promise<{ message: string; error?: boolean; href?: string }> {
  const admin = await requireAdminUser();
  const parsed = z.object({
    id: z.string().uuid(),
    intent: z.enum(["send", "process", "retry", "cancel", "duplicate", "archive"]),
  }).safeParse({ id: formData.get("id"), intent: formData.get("intent") });
  if (!parsed.success) return { message: "Invalid update action.", error: true };
  const { id, intent } = parsed.data;
  try {
    if (intent === "process") {
      const result = await dispatchDueAdminMessages({ messageId: id, messageLimit: 1 });
      revalidatePath(`/admin/updates/${id}`);
      revalidatePath("/admin/updates");
      return { message: result.messagesProcessed ? `Batch finished: ${result.emailSent} emails accepted, ${result.failed} recipients failed. Refresh the report for results.` : "Nothing due, or another worker is processing this update." };
    }
    const nextId = await prisma.$transaction(async (tx) => {
      const message = await tx.adminMessage.findFirst({ where: { id, deletedAt: null } });
      if (!message) throw new Error("Update not found.");
      if (intent === "duplicate") {
        const copy = await tx.adminMessage.create({ data: {
          title: message.title, body: message.body, type: message.type,
          channel: message.channel, audience: message.audience,
          audienceMeta: message.audienceMeta as Prisma.InputJsonValue | undefined ?? undefined,
          actionUrl: message.actionUrl, universityId: message.universityId,
          createdById: admin.id, status: AdminMessageStatus.DRAFT,
        } });
        await tx.auditLog.create({ data: { action: AuditAction.CREATE, actorId: admin.id, entityType: "AdminMessage", entityId: copy.id, after: { duplicatedFrom: id } } });
        return copy.id;
      }
      let data: Prisma.AdminMessageUpdateManyMutationInput;
      if (intent === "send") {
        if (message.status !== "DRAFT") throw new Error("Only a draft can be queued with this action.");
        data = { status: AdminMessageStatus.QUEUED, queuedAt: new Date(), scheduledFor: null };
      } else if (intent === "retry") {
        if (message.status !== "FAILED" && message.status !== "SENT") throw new Error("Wait for the current delivery to finish before retrying.");
        data = { status: AdminMessageStatus.QUEUED, queuedAt: new Date(), failedAt: null, sentAt: null, failureReason: null };
      } else if (intent === "cancel") {
        if (message.status !== "DRAFT" && message.status !== "QUEUED" && message.status !== "SCHEDULED") throw new Error("Only an idle draft, queued or scheduled update can be canceled.");
        data = { status: AdminMessageStatus.CANCELED, canceledAt: new Date() };
      } else {
        if (message.status !== "SENT" && message.status !== "FAILED" && message.status !== "CANCELED") throw new Error("Finish or cancel delivery before archiving.");
        data = { status: AdminMessageStatus.ARCHIVED };
      }
      if ((intent === "send" || intent === "retry") && (message.channel === "EMAIL" || message.channel === "BOTH")) {
        const issue = getAdminEmailSetupIssue();
        if (issue) throw new Error(issue);
      }
      const changed = await tx.adminMessage.updateMany({ where: { id, status: message.status, updatedAt: message.updatedAt }, data });
      if (changed.count !== 1) throw new Error("This update changed. Refresh before trying again.");
      if (intent === "retry") {
        await tx.adminMessageRecipient.updateMany({ where: { messageId: id, status: "FAILED" }, data: { status: "PENDING" } });
      }
      await tx.auditLog.create({ data: { action: AuditAction.UPDATE, actorId: admin.id, entityType: "AdminMessage", entityId: id, after: { intent } } });
      return id;
    });
    if (intent === "send" || intent === "retry") {
      after(async () => { await dispatchDueAdminMessages({ messageId: id, messageLimit: 1 }); });
    }
    revalidatePath("/admin/updates");
    revalidatePath(`/admin/updates/${id}`);
    return { message: intent === "duplicate" ? "Draft copy created." : "Update saved.", href: intent === "duplicate" ? `/admin/updates/${nextId}` : undefined };
  } catch (error) {
    unstable_rethrow(error);
    return { message: error instanceof Error ? error.message : "Could not manage this update.", error: true };
  }
}
