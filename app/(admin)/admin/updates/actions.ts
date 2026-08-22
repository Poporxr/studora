"use server";

import { revalidatePath } from "next/cache";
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
    return 0;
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
  const now = new Date();

  await prisma.$transaction(async (tx) => {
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
  });

  revalidatePath("/admin/updates");

  if (status === AdminMessageStatus.DRAFT) {
    return { message: "Update saved as a draft." };
  }

  if (status === AdminMessageStatus.SCHEDULED) {
    return { message: "Update scheduled for delivery." };
  }

  return { message: "Update queued for delivery." };
}
