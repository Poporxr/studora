import { getEntitledSubscription } from "@/lib/subscription";
import { generateSubscriptionManagementLink } from "@/lib/paystack";
import prisma from "@/lib/prisma";

export async function getBillingManagementUrl(userId: string, subscriptionId?: string) {
  const subscription = subscriptionId ? await prisma.subscription.findFirst({ where: { id: subscriptionId, userId } }) : await getEntitledSubscription(userId);
  if (subscription?.provider === "APPLE") return "https://apps.apple.com/account/subscriptions";
  if (subscription?.provider === "GOOGLE") return "https://play.google.com/store/account/subscriptions";
  if (subscription?.provider !== "PAYSTACK" || !subscription.providerSubscriptionId) {
    throw new Error("Subscription management is not available yet. Please contact Studora support if you need help.");
  }
  const { link } = await generateSubscriptionManagementLink(subscription.providerSubscriptionId);
  const url = new URL(link);
  if (url.protocol !== "https:" || !(url.hostname === "paystack.com" || url.hostname.endsWith(".paystack.com"))) throw new Error("Invalid subscription management link.");
  return link;
}
