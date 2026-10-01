"use server";

import { revalidatePath } from "next/cache";
import {
  ResourceReportStatus,
  UpdateType,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { createStudentNotification } from "@/lib/student-notification-delivery";
import { sendResourceReportStatusEmail } from "@/lib/email/send-resource-report-status-email";

type ReportActionResult = {
  message: string;
};

function normalizeResolutionNote(note: string | undefined) {
  return note?.trim() ?? "";
}

function formatStatus(status: ResourceReportStatus) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function updateResourceReportStatus(
  reportId: string,
  status: ResourceReportStatus,
  note?: string,
): Promise<ReportActionResult> {
  const admin = await requireAdminUser();
  const resolutionNote = normalizeResolutionNote(note);

  if (
    (status === ResourceReportStatus.RESOLVED ||
      status === ResourceReportStatus.DISMISSED) &&
    resolutionNote.length < 8
  ) {
    throw new Error("Add a clear review note before closing this report.");
  }

  const report = await prisma.resourceReport.findUnique({
    where: { id: reportId },
    select: {
      id: true,
      reporterId: true,
      resource: {
        select: {
          id: true,
          slug: true,
          title: true,
        },
      },
      reporter: {
        select: {
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  if (!report) {
    throw new Error("Report not found.");
  }

  const reviewedAt =
    status === ResourceReportStatus.OPEN ? null : new Date();

  await prisma.resourceReport.update({
    where: { id: report.id },
    data: {
      resolutionNote:
        status === ResourceReportStatus.RESOLVED ||
        status === ResourceReportStatus.DISMISSED
          ? resolutionNote
          : null,
      reviewedAt,
      reviewedById: status === ResourceReportStatus.OPEN ? null : admin.id,
      status,
    },
  });

  if (
    status === ResourceReportStatus.RESOLVED ||
    status === ResourceReportStatus.DISMISSED
  ) {
    const reporterName = [report.reporter.firstName, report.reporter.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() || report.reporter.email;

    await createStudentNotification({
      actionUrl: `/student/home?document=${report.resource.slug}`,
      body:
        status === ResourceReportStatus.RESOLVED
          ? `Your report on ${report.resource.title} has been reviewed and resolved.`
          : `Your report on ${report.resource.title} has been reviewed and closed.`,
      metadata: {
        reportId: report.id,
        resourceId: report.resource.id,
        status,
      },
      title: `Report ${formatStatus(status).toLowerCase()}`,
      type: UpdateType.RESOURCE,
      userId: report.reporterId,
    });

    // Send email notification
    try {
      await sendResourceReportStatusEmail({
        recipientEmail: report.reporter.email,
        recipientName: reporterName,
        resourceTitle: report.resource.title,
        status: status === ResourceReportStatus.RESOLVED ? "resolved" : "dismissed",
        resolutionNote,
      });
    } catch (error) {
      console.error("Failed to send resource report status email:", error);
      // Don't throw - continue with the process even if email fails
    }
  } else if (status === ResourceReportStatus.REVIEWING) {
    // Send in-app notification when review starts
    await createStudentNotification({
      actionUrl: `/student/home?document=${report.resource.slug}`,
      body: `Your report on ${report.resource.title} is being reviewed by our moderation team.`,
      metadata: {
        reportId: report.id,
        resourceId: report.resource.id,
        status,
      },
      title: "Report under review",
      type: UpdateType.RESOURCE,
      userId: report.reporterId,
    });
  }

  revalidatePath("/admin/reports");
  revalidatePath(`/admin/resources/${report.resource.id}`);

  return {
    message: `Report marked ${formatStatus(status).toLowerCase()}.`,
  };
}
