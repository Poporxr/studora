import {
  PlanTier,
  type PaymentStatus,
  type SubscriptionStatus,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { ENTITLED_SUBSCRIPTION_STATUSES } from "@/lib/subscription";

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
  activeSubscription: {
    id: string;
    status: SubscriptionStatus;
    currentPeriodStart: Date | null;
    currentPeriodEnd: Date | null;
    canceledAt: Date | null;
    provider: string | null;
    plan: {
      name: string;
      slug: string;
      tier: PlanTier;
      priceCents: number;
      currency: string;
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
};

function formatNaira(priceCents: number) {
  const naira = Math.floor(priceCents / 100);
  return `NGN ${naira.toLocaleString("en-NG")}`;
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

  return {
    ...fallback,
    id: plan.id,
    slug: plan.slug,
    name: fallback.name,
    tier: plan.tier,
    priceCents: plan.priceCents,
    priceFormatted: formatNaira(plan.priceCents),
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
}

export async function getStudentBillingData(userId: string): Promise<StudentBillingData> {
  const [activeSubscription, dbPlans, creditBalance, recentPayments] = await Promise.all([
    prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: ENTITLED_SUBSCRIPTION_STATUSES },
      },
      orderBy: [{ currentPeriodEnd: "desc" }, { startedAt: "desc" }],
      select: {
        id: true,
        status: true,
        currentPeriodStart: true,
        currentPeriodEnd: true,
        canceledAt: true,
        provider: true,
        plan: {
          select: {
            name: true,
            slug: true,
            tier: true,
            priceCents: true,
            currency: true,
          },
        },
      },
    }),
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
  ]);

  return {
    activeSubscription,
    creditBalance,
    plans: (dbPlans.length > 0 ? dbPlans : DEFAULT_SAGE_PLANS).map(mergePlanWithFallback),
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
  return {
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
      currency: "NGN",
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
    sageCredits: data.creditBalance
      ? {
          monthly: data.creditBalance.monthlyCredits,
          remaining: Math.max(0, data.creditBalance.monthlyCredits - data.creditBalance.usedCredits),
          resetAt: data.creditBalance.resetAt.toISOString(),
          used: data.creditBalance.usedCredits,
        }
      : null,
    recentPayments: data.recentPayments.map((payment) => ({
      id: payment.id,
      reference: payment.reference,
      amountCents: payment.amountCents,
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
