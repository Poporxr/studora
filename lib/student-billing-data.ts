import {
  PlanTier,
  type PaymentStatus,
  type SubscriptionStatus,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getEntitledSubscription } from "@/lib/subscription";
import { subscriptionState, subscriptionAccessUntil, entitledSubscriptionWhere, subscriptionOrder } from "@/lib/subscription-policy";
import { getStoreProducts, storeBillingConfigured } from "@/lib/store-billing-config";

export type SagePlanDisplay = {
  id?: string;
  slug: string;
  name: string;
  tier: PlanTier;
  priceCents: number;
  priceFormatted: string;
  interval: string;
  description: string;
  featured: boolean;
  dailyMessages: number;
  monthlyCredits: number;
  maxInputChars: number;
  chatRetentionDays: number | null;
  canUploadDocuments: boolean;
  canAskAboutPosts: boolean;
  canOpenBookmarks: boolean;
  subscriptionBadge: boolean;
  features: string[];
  providerPriceId?: string | null;
  currency?: string;
};

export const DEFAULT_SAGE_PLANS: SagePlanDisplay[] = [
  {
    slug: "free-monthly",
    name: "Studora Free",
    tier: PlanTier.FREE,
    priceCents: 0,
    priceFormatted: "NGN 0",
    interval: "monthly",
    description: "A starter plan for everyday questions.",
    featured: false,
    dailyMessages: 10,
    monthlyCredits: 300,
    maxInputChars: 1000,
    chatRetentionDays: 3,
    canUploadDocuments: false,
    canAskAboutPosts: false,
    canOpenBookmarks: false,
    subscriptionBadge: false,
    features: [
      "10 Sage messages per day",
      "3-day Sage chat history",
      "Basic text-only Sage help",
      "No document uploads in Sage",
      "No post or bookmark context in Sage",
    ],
  },
  {
    slug: "pro-monthly",
    name: "Studora Plus",
    tier: PlanTier.PRO,
    priceCents: 250_000,
    priceFormatted: "NGN 2,500",
    interval: "monthly",
    description: "Built for regular studying and course work.",
    featured: true,
    dailyMessages: 50,
    monthlyCredits: 1500,
    maxInputChars: 6000,
    chatRetentionDays: 90,
    canUploadDocuments: true,
    canAskAboutPosts: true,
    canOpenBookmarks: true,
    subscriptionBadge: false,
    features: [
      "50 Sage messages per day",
      "Sage document uploads and analysis",
      "Ask Sage about posts and saved items",
      "90-day Sage chat history",
      "Higher Sage limits for regular study",
    ],
  },
  {
    slug: "premium-monthly",
    name: "Studora Pro",
    tier: PlanTier.PREMIUM,
    priceCents: 500_000,
    priceFormatted: "NGN 5,000",
    interval: "monthly",
    description: "Built for exams, projects, and deep study sessions.",
    featured: false,
    dailyMessages: 150,
    monthlyCredits: 4500,
    maxInputChars: 10000,
    chatRetentionDays: null,
    canUploadDocuments: true,
    canAskAboutPosts: true,
    canOpenBookmarks: true,
    subscriptionBadge: true,
    features: [
      "150 Sage messages per day",
      "Larger Sage document and resource context",
      "Long-term Sage chat history",
      "Priority Sage capacity during busy periods",
      "Subscriber badge included",
    ],
  },
];

export type BillingPaymentRow = {
  amountKnown: boolean;
  provider: string;
  id: string;
  reference: string;
  amountCents: number;
  currency: string;
  status: PaymentStatus;
  method: string | null;
  channel: string | null;
  failureReason: string | null;
  gatewayResponse: string | null;
  paidAt: Date | null;
  verifiedAt: Date | null;
  createdAt: Date;
  plan: { name: string; tier: PlanTier } | null;
  invoice: { invoiceNo: string; pdfUrl: string | null } | null;
};

export type StudentBillingData = {
  checkoutReservation: { id: string; provider: string; planSlug: string; createdAt: Date } | null;
  pendingPayment: { reference: string } | null;
  billingSubscriptions: NonNullable<StudentBillingData["activeSubscription"]>[];
  userId: string;
  activeSubscription: {
    id: string;
    status: SubscriptionStatus;
    currentPeriodStart: Date | null;
    currentPeriodEnd: Date | null;
    canceledAt: Date | null;
    provider: string | null;
    providerSubscriptionId: string | null;
    plan: {
      name: string;
      slug: string;
      tier: PlanTier;
      priceCents: number;
      currency: string;
      interval: string;
    };
  } | null;
  creditBalance: {
    monthlyCredits: number;
    periodKey: string;
    resetAt: Date;
    usedCredits: number;
  } | null;
  plans: SagePlanDisplay[];
  recentPayments: BillingPaymentRow[];
  currentPlan: SagePlanDisplay;
};

function formatNaira(priceCents: number, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 2 }).format(priceCents / 100);
}

function readPositiveInt(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergePlanWithFallback(plan: {
  id?: string;
  slug: string;
  name: string;
  tier: PlanTier;
  priceCents: number;
  currency?: string;
  sageBookmarkContextEnabled?: boolean;
  sageChatRetentionDays?: number | null;
  sageDailyMessageLimit?: number;
  sageDocumentUploadsEnabled?: boolean;
  sageMaxInputChars?: number;
  sageMonthlyCredits?: number;
  sagePostContextEnabled?: boolean;
  subscriptionBadgeEnabled?: boolean;
  interval?: string;
  toolLimits?: unknown;
  providerPriceId?: string | null;
}) {
  const fallback =
    DEFAULT_SAGE_PLANS.find((defaultPlan) => defaultPlan.tier === plan.tier) ??
    DEFAULT_SAGE_PLANS[0];
  const limits = isObject(plan.toolLimits)
    ? plan.toolLimits.SAGE ?? plan.toolLimits.SAGE_AI ?? plan.toolLimits.sage
    : null;
  const limitObject = isObject(limits) ? limits : {};

  const result = {
    ...fallback,
    id: plan.id,
    slug: plan.slug,
    name: plan.name,
    tier: plan.tier,
    priceCents: plan.priceCents,
    currency: plan.currency ?? "NGN",
    priceFormatted: formatNaira(plan.priceCents, plan.currency),
    interval: typeof plan.interval === "string" ? plan.interval.toLowerCase() : fallback.interval,
    dailyMessages:
      readPositiveInt(plan.sageDailyMessageLimit) ??
      readPositiveInt(limitObject.generationsPerDay) ??
      readPositiveInt(limitObject.messagesPerDay) ??
      fallback.dailyMessages,
    monthlyCredits:
      readPositiveInt(plan.sageMonthlyCredits) ??
      readPositiveInt(limitObject.monthlyCredits) ??
      fallback.monthlyCredits,
    maxInputChars:
      readPositiveInt(plan.sageMaxInputChars) ??
      readPositiveInt(limitObject.maxInputChars) ??
      fallback.maxInputChars,
    chatRetentionDays:
      plan.sageChatRetentionDays === null || typeof plan.sageChatRetentionDays === "number"
        ? plan.sageChatRetentionDays
        : fallback.chatRetentionDays,
    canUploadDocuments: plan.sageDocumentUploadsEnabled ?? fallback.canUploadDocuments,
    canAskAboutPosts: plan.sagePostContextEnabled ?? fallback.canAskAboutPosts,
    canOpenBookmarks: plan.sageBookmarkContextEnabled ?? fallback.canOpenBookmarks,
    subscriptionBadge: plan.subscriptionBadgeEnabled ?? fallback.subscriptionBadge,
    providerPriceId: plan.providerPriceId,
  };
  result.features = [
    `${result.dailyMessages} Sage messages per day`,
    `${result.monthlyCredits.toLocaleString("en-NG")} Sage credits per month`,
    result.canUploadDocuments ? "Sage document uploads and analysis" : "Text-only Sage conversations",
    result.canAskAboutPosts && result.canOpenBookmarks ? "Ask about posts and starred items" : result.canAskAboutPosts ? "Ask about posts" : result.canOpenBookmarks ? "Ask about starred items" : "Basic study context",
    result.chatRetentionDays === null ? "Long-term Sage chat history" : `${result.chatRetentionDays}-day Sage chat history`,
    result.subscriptionBadge ? "Pro subscriber badge included" : "Standard profile",
  ];
  return result;
}

export async function getStudentBillingData(userId: string): Promise<StudentBillingData> {
  const [activeSubscription, dbPlans, creditBalance, recentPayments, checkoutReservation, billingSubscriptions, pendingPayment] = await Promise.all([
    getEntitledSubscription(userId),
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { priceCents: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        tier: true,
        interval: true,
        priceCents: true,
        currency: true,
        toolLimits: true,
        providerPriceId: true,
        sageBookmarkContextEnabled: true,
        sageChatRetentionDays: true,
        sageDailyMessageLimit: true,
        sageDocumentUploadsEnabled: true,
        sageMaxInputChars: true,
        sageMonthlyCredits: true,
        sagePostContextEnabled: true,
        subscriptionBadgeEnabled: true,
      },
    }),
    prisma.sageCreditBalance.findUnique({
      where: { userId },
      select: {
        monthlyCredits: true,
        periodKey: true,
        resetAt: true,
        usedCredits: true,
      },
    }),
    prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        reference: true,
        amountCents: true,
        amountKnown: true,
        provider: true,
        currency: true,
        status: true,
        method: true,
        channel: true,
        failureReason: true,
        gatewayResponse: true,
        paidAt: true,
        verifiedAt: true,
        createdAt: true,
        plan: { select: { name: true, tier: true } },
        invoice: { select: { invoiceNo: true, pdfUrl: true } },
      },
    }),
    prisma.billingCheckoutReservation.findUnique({ where: { userId }, select: { id: true, provider: true, planSlug: true, createdAt: true } }),
    prisma.subscription.findMany({ where: { userId, OR: [entitledSubscriptionWhere(), { provider: "PAYSTACK", providerSubscriptionId: { not: null }, canceledAt: null }] }, include: { plan: true }, orderBy: subscriptionOrder }),
    prisma.payment.findFirst({ where: { userId, status: "PENDING" }, orderBy: { createdAt: "asc" }, select: { reference: true } }),
  ]);

  return {
    userId,
    checkoutReservation,
    billingSubscriptions,
    pendingPayment,
    activeSubscription,
    creditBalance,
    currentPlan: mergePlanWithFallback(activeSubscription?.plan ?? dbPlans.find((plan) => plan.tier === PlanTier.FREE) ?? DEFAULT_SAGE_PLANS[0]),
    plans: dbPlans.map(mergePlanWithFallback),
    recentPayments,
  };
}

export async function getPublicSagePlans(): Promise<SagePlanDisplay[]> {
  const dbPlans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: [{ priceCents: "asc" }, { slug: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      tier: true,
      interval: true,
      priceCents: true,
      currency: true,
      toolLimits: true,
      providerPriceId: true,
      sageBookmarkContextEnabled: true,
      sageChatRetentionDays: true,
      sageDailyMessageLimit: true,
      sageDocumentUploadsEnabled: true,
      sageMaxInputChars: true,
      sageMonthlyCredits: true,
      sagePostContextEnabled: true,
      subscriptionBadgeEnabled: true,
    },
  });

  return (dbPlans.length > 0 ? dbPlans : DEFAULT_SAGE_PLANS).map(mergePlanWithFallback);
}

export function toMobileBillingPayload(data: StudentBillingData) {
  const state = subscriptionState(data.activeSubscription);
  const now = new Date();
  const resetAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const used = data.creditBalance && data.creditBalance.resetAt > now ? data.creditBalance.usedCredits : 0;
  const restart = data.billingSubscriptions.length === 1 ? data.billingSubscriptions[0] : null;
  const restartPlanSlug = restart?.provider === "PAYSTACK" && restart.providerSubscriptionId && !restart.canceledAt && restart.currentPeriodEnd && restart.currentPeriodEnd <= now ? restart.plan.slug : null;
  return {
    billingUserId: data.userId,
    apiVersion: 3,
    restartPlanSlug,
    pendingPayment: data.pendingPayment,
    checkoutReservation: data.checkoutReservation ? { ...data.checkoutReservation, createdAt: data.checkoutReservation.createdAt.toISOString() } : null,
    billingSubscriptions: data.billingSubscriptions.map((subscription) => ({ id: subscription.id, name: subscription.plan.name, provider: subscription.provider, state: subscriptionState(subscription), accessUntil: subscriptionAccessUntil(subscription)?.toISOString() ?? null, canManage: Boolean(subscription.providerSubscriptionId) && ["PAYSTACK", "APPLE", "GOOGLE"].includes(subscription.provider ?? "") })),
    storeBilling: { configured: storeBillingConfigured(), products: getStoreProducts() },
    state,
    currentPlan: data.currentPlan,
    accessUntil: data.activeSubscription ? subscriptionAccessUntil(data.activeSubscription)?.toISOString() ?? null : null,
    canManage: Boolean(data.activeSubscription?.providerSubscriptionId) && ["PAYSTACK", "APPLE", "GOOGLE"].includes(data.activeSubscription?.provider ?? ""),
    subscription: data.activeSubscription
      ? {
          id: data.activeSubscription.id,
          status: data.activeSubscription.status,
          currentPeriodStart: data.activeSubscription.currentPeriodStart?.toISOString() ?? null,
          currentPeriodEnd: data.activeSubscription.currentPeriodEnd?.toISOString() ?? null,
          canceledAt: data.activeSubscription.canceledAt?.toISOString() ?? null,
          provider: data.activeSubscription.provider,
          plan: data.activeSubscription.plan,
        }
      : null,
    plans: data.plans.map((plan) => ({
      id: plan.id,
      slug: plan.slug,
      name: plan.name,
      tier: plan.tier,
      priceCents: plan.priceCents,
      currency: plan.currency ?? "NGN",
      checkout: {
        allowed: !data.checkoutReservation && !data.pendingPayment && (!data.billingSubscriptions.length || plan.slug === restartPlanSlug) && Boolean(plan.id && plan.providerPriceId) && plan.tier !== PlanTier.FREE,
        reason: data.checkoutReservation || data.pendingPayment ? "A checkout is awaiting confirmation. Open Billing before paying again." : data.billingSubscriptions.length && plan.slug !== restartPlanSlug ? "Manage your existing subscription before starting another plan." : !plan.providerPriceId ? "This plan is not available for checkout." : null,
      },
      priceFormatted: plan.priceFormatted,
      interval: plan.interval,
      description: plan.description,
      featured: plan.featured,
      sage: {
        dailyMessages: plan.dailyMessages,
        monthlyCredits: plan.monthlyCredits,
        maxInputChars: plan.maxInputChars,
        chatRetentionDays: plan.chatRetentionDays,
        canUploadDocuments: plan.canUploadDocuments,
        canAskAboutPosts: plan.canAskAboutPosts,
        canOpenBookmarks: plan.canOpenBookmarks,
      },
      subscriptionBadge: plan.subscriptionBadge,
      features: plan.features,
    })),
    sageCredits: { monthly: data.currentPlan.monthlyCredits, remaining: Math.max(0, data.currentPlan.monthlyCredits - used), used, resetAt: resetAt.toISOString() },
    recentPayments: data.recentPayments.map((payment) => ({
      id: payment.id,
      reference: payment.reference,
      amountCents: payment.amountCents,
      amountKnown: payment.amountKnown,
      provider: payment.provider,
      currency: payment.currency,
      status: payment.status,
      method: payment.method,
      channel: payment.channel,
      failureReason: payment.failureReason,
      gatewayResponse: payment.gatewayResponse,
      paidAt: payment.paidAt?.toISOString() ?? null,
      verifiedAt: payment.verifiedAt?.toISOString() ?? null,
      createdAt: payment.createdAt.toISOString(),
      plan: payment.plan,
      invoice: payment.invoice,
    })),
  };
}
