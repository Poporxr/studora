import {
  NotificationEventType,
  SubscriptionStatus,
  UpdateType,
} from "@/app/generated/prisma/client";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { sendSubscriptionOverdueEmail } from "@/lib/email/send-subscription-overdue-email";
import prisma from "@/lib/prisma";
import { reconcileSubscriptionExpiry } from "@/lib/billing-reconciliation";
import { getEntitledSubscription } from "@/lib/subscription";
import { SUBSCRIPTION_GRACE_DAYS } from "@/lib/subscription-policy";
import { createStudentNotification } from "@/lib/student-notification-delivery";

const DAY_MS = 24 * 60 * 60 * 1000;
const REMINDER_AFTER_DAYS = 2;
const EXPIRE_AFTER_DAYS = SUBSCRIPTION_GRACE_DAYS;

type OverdueStage = "initial" | "reminder" | "expired";

type ProcessOverdueSubscriptionsOptions = {
  batchSize?: number;
  now?: Date;
};

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

function daysSince(date: Date, now: Date) {
  return Math.floor((now.getTime() - date.getTime()) / DAY_MS);
}

function recipientName(user: {
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || "there";
}

async function hasSentStage(subscriptionId: string, stage: OverdueStage, overdueSince: Date) {
  const notification = await prisma.notification.findFirst({
    where: {
      eventType: NotificationEventType.PAYMENT,
      metadata: {
        path: ["subscriptionId"],
        equals: subscriptionId,
      },
      createdAt: { gte: overdueSince },
      title:
        stage === "expired"
          ? "Your Studora plan moved to Free"
          : stage === "reminder"
            ? "Your Studora renewal is still due"
            : "Your Studora renewal needs attention",
    },
    select: { id: true },
  });

  return Boolean(notification);
}

async function sendOverdueNotice({
  overdueSince,
  planName,
  stage,
  subscriptionId,
  user,
}: {
  overdueSince: Date;
  planName: string;
  stage: OverdueStage;
  subscriptionId: string;
  user: {
    email: string;
    firstName: string | null;
    id: string;
    lastName: string | null;
    username: string | null;
  };
}) {
  if (await hasSentStage(subscriptionId, stage, overdueSince)) {
    return { emailSent: false, notificationSent: false, skipped: true };
  }

  const title =
    stage === "expired"
      ? "Your Studora plan moved to Free"
      : stage === "reminder"
        ? "Your Studora renewal is still due"
        : "Your Studora renewal needs attention";
  const body =
    stage === "expired"
      ? "Your renewal was not completed within the grace period, so your plan has been moved back to Free."
      : stage === "reminder"
        ? "Your renewal is still unpaid. Open Billing to restart your subscription. Paystack will not retry this charge automatically."
        : "Your renewal payment did not complete. Open Billing to restart your subscription during Studora's five-day grace period.";

  await createStudentNotification({
    actionUrl: "/student/settings/billing",
    body,
    eventType: NotificationEventType.PAYMENT,
    metadata: toInputJson({
      overdueSince: overdueSince.toISOString(),
      stage,
      subscriptionId,
    }),
    title,
    type: UpdateType.GENERAL,
    userId: user.id,
  });

  let emailSent = true;

  try {
    await sendSubscriptionOverdueEmail({
      overdueSince,
      planName,
      recipientEmail: user.email,
      recipientName: recipientName(user),
      stage,
    });
  } catch (error) {
    emailSent = false;
    console.error("[subscription-overdue] email failed", {
      error: error instanceof Error ? error.message : error,
      stage,
      subscriptionId,
      userId: user.id,
    });
  }

  return { emailSent, notificationSent: true, skipped: false };
}

export async function processOverdueSubscriptions({
  batchSize = 100,
  now = new Date(),
}: ProcessOverdueSubscriptionsOptions = {}) {
  const reconciliation = await reconcileSubscriptionExpiry(now);
  const subscriptions = await prisma.subscription.findMany({
    where: { provider: "PAYSTACK", canceledAt: null, status: { in: [SubscriptionStatus.PAST_DUE, SubscriptionStatus.EXPIRED] }, currentPeriodEnd: { lte: now } },
    orderBy: { updatedAt: "asc" },
    select: {
      id: true,
      currentPeriodEnd: true,
      user: {
        select: {
          email: true,
          firstName: true,
          id: true,
          lastName: true,
          username: true,
        },
      },
      plan: { select: { name: true } },
    },
    take: batchSize,
  });

  let emailsFailed = 0;
  let emailsSent = 0;
  const expired = reconciliation.expired;
  let initialNoticesSent = 0;
  let reminderNoticesSent = 0;
  let skipped = 0;

  for (const subscription of subscriptions) {
    const overdueSince = subscription.currentPeriodEnd!;
    const overdueDays = daysSince(overdueSince, now);
    // Rotate bounded batches without changing the grace-period anchor.
    await prisma.subscription.update({ where: { id: subscription.id }, data: { updatedAt: now } });

    if (overdueDays >= EXPIRE_AFTER_DAYS) {
      if (await getEntitledSubscription(subscription.user.id)) { skipped += 1; continue; }

      const result = await sendOverdueNotice({
        overdueSince,
        planName: subscription.plan.name,
        stage: "expired",
        subscriptionId: subscription.id,
        user: subscription.user,
      });

      if (result.skipped) skipped += 1;
      if (result.emailSent) emailsSent += 1;
      if (result.notificationSent && !result.emailSent) emailsFailed += 1;
      continue;
    }

    if (overdueDays >= REMINDER_AFTER_DAYS) {
      const result = await sendOverdueNotice({
        overdueSince,
        planName: subscription.plan.name,
        stage: "reminder",
        subscriptionId: subscription.id,
        user: subscription.user,
      });

      if (result.skipped) skipped += 1;
      if (result.notificationSent) reminderNoticesSent += 1;
      if (result.emailSent) emailsSent += 1;
      if (result.notificationSent && !result.emailSent) emailsFailed += 1;
      continue;
    }

    const result = await sendOverdueNotice({
      overdueSince,
      planName: subscription.plan.name,
      stage: "initial",
      subscriptionId: subscription.id,
      user: subscription.user,
    });

    if (result.skipped) skipped += 1;
    if (result.notificationSent) initialNoticesSent += 1;
    if (result.emailSent) emailsSent += 1;
    if (result.notificationSent && !result.emailSent) emailsFailed += 1;
  }

  return {
    checked: subscriptions.length,
    emailsFailed,
    emailsSent,
    expired,
    initialNoticesSent,
    nextRunShouldCatchBefore: addDays(now, 1).toISOString(),
    reminderNoticesSent,
    skipped,
  };
}
