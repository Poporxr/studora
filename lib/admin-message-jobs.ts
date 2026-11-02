import { Client } from "@upstash/qstash";

export async function enqueueAdminMessage(messageId: string, scheduledFor?: Date | null) {
  const token = process.env.QSTASH_TOKEN;
  const baseUrl = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  if (!token || !baseUrl || !process.env.QSTASH_CURRENT_SIGNING_KEY || !process.env.QSTASH_NEXT_SIGNING_KEY) {
    return { queued: false, reason: "QStash is not fully configured. Remaining delivery will use the daily cron or manual batches." };
  }
  try {
    const url = new URL("/api/qstash/admin-messages", baseUrl);
    if (url.protocol !== "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
      return { queued: false, reason: "QStash needs a public HTTPS app URL. Daily cron or manual batches remain available." };
    }
    const client = new Client({ token, baseUrl: process.env.QSTASH_URL });
    await client.publishJSON({
      url: url.toString(), body: { messageId },
      ...(scheduledFor ? { notBefore: Math.ceil(scheduledFor.getTime() / 1000) } : { delay: 2 }),
      flowControl: { key: "admin-message-delivery", parallelism: 1 },
      retries: 5, timeout: 60,
      label: "admin-message-delivery",
    });
    return { queued: true, reason: null };
  } catch (error) {
    console.error("[admin-message-jobs] Queue publish failed", error);
    return { queued: false, reason: "QStash could not queue this delivery. Check its quota, maximum scheduling delay and app URL. Daily cron or manual batches remain available." };
  }
}
