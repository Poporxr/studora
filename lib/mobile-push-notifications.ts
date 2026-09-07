import { PushTokenPlatform, type Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";
const EXPO_PUSH_TOKEN_PATTERN = /^ExponentPushToken\[[^\]]+\]$|^ExpoPushToken\[[^\]]+\]$/;
const PUSH_BATCH_SIZE = 100;

type RegisterMobilePushTokenInput = {
  appVersion?: string | null;
  buildVersion?: string | null;
  deviceId?: string | null;
  metadata?: Prisma.InputJsonValue;
  platform?: string | null;
  projectId?: string | null;
  token: string;
  userId: string;
};

type PushPayload = {
  actionUrl?: string | null;
  body?: string | null;
  data?: Record<string, unknown>;
  notificationId?: string;
  title: string;
  userId: string;
};

type PushSendResult = {
  failed: number;
  sent: number;
};

function normalizePlatform(value?: string | null) {
  const normalized = value?.toUpperCase();

  if (normalized === "ANDROID") return PushTokenPlatform.ANDROID;
  if (normalized === "IOS") return PushTokenPlatform.IOS;
  if (normalized === "WEB") return PushTokenPlatform.WEB;

  return PushTokenPlatform.UNKNOWN;
}

function isValidExpoPushToken(token: string) {
  return EXPO_PUSH_TOKEN_PATTERN.test(token);
}

function chunk<T>(items: T[], size: number) {
  const result: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }

  return result;
}

async function disableToken(token: string, reason: string) {
  await prisma.mobilePushToken.updateMany({
    where: { token },
    data: {
      disabledAt: new Date(),
      enabled: false,
      failureCount: { increment: 1 },
      lastFailureAt: new Date(),
      lastFailureReason: reason,
    },
  });
}

export async function registerMobilePushToken({
  appVersion,
  buildVersion,
  deviceId,
  metadata,
  platform,
  projectId,
  token,
  userId,
}: RegisterMobilePushTokenInput) {
  const normalizedToken = token.trim();

  if (!isValidExpoPushToken(normalizedToken)) {
    throw new Error("Invalid Expo push token.");
  }

  return prisma.mobilePushToken.upsert({
    where: { token: normalizedToken },
    create: {
      appVersion: appVersion || null,
      buildVersion: buildVersion || null,
      deviceId: deviceId || null,
      enabled: true,
      lastSeenAt: new Date(),
      metadata,
      platform: normalizePlatform(platform),
      projectId: projectId || null,
      token: normalizedToken,
      userId,
    },
    update: {
      appVersion: appVersion || null,
      buildVersion: buildVersion || null,
      deviceId: deviceId || null,
      disabledAt: null,
      enabled: true,
      lastSeenAt: new Date(),
      metadata,
      platform: normalizePlatform(platform),
      projectId: projectId || null,
      userId,
    },
  });
}

export async function disableMobilePushToken(userId: string, token: string) {
  await prisma.mobilePushToken.updateMany({
    where: { token: token.trim(), userId },
    data: {
      disabledAt: new Date(),
      enabled: false,
    },
  });
}

export async function sendPushNotificationToUser({
  actionUrl,
  body,
  data,
  notificationId,
  title,
  userId,
}: PushPayload): Promise<PushSendResult> {
  const tokens = await prisma.mobilePushToken.findMany({
    where: { enabled: true, userId },
    orderBy: { lastSeenAt: "desc" },
    select: { token: true },
    take: 10,
  });

  if (tokens.length === 0) {
    return { failed: 0, sent: 0 };
  }

  let sent = 0;
  let failed = 0;

  for (const tokenBatch of chunk(tokens, PUSH_BATCH_SIZE)) {
    const response = await fetch(EXPO_PUSH_ENDPOINT, {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
      },
      body: JSON.stringify(
        tokenBatch.map(({ token }) => ({
          body: body ?? undefined,
          data: {
            ...(data ?? {}),
            actionUrl: actionUrl ?? undefined,
            notificationId,
          },
          channelId: "default",
          priority: "high",
          sound: "default",
          title,
          to: token,
        })),
      ),
    });

    if (!response.ok) {
      failed += tokenBatch.length;
      continue;
    }

    const payload = (await response.json().catch(() => null)) as {
      data?: Array<{
        details?: { error?: string };
        status?: string;
      }>;
    } | null;

    const tickets = payload?.data ?? [];

    await Promise.all(
      tokenBatch.map(async ({ token }, index) => {
        const ticket = tickets[index];

        if (ticket?.status === "ok") {
          sent += 1;
          return;
        }

        failed += 1;
        const reason = ticket?.details?.error || "Expo push delivery failed.";

        if (reason === "DeviceNotRegistered") {
          await disableToken(token, reason);
          return;
        }

        await prisma.mobilePushToken.updateMany({
          where: { token },
          data: {
            failureCount: { increment: 1 },
            lastFailureAt: new Date(),
            lastFailureReason: reason,
          },
        });
      }),
    );
  }

  return { failed, sent };
}
