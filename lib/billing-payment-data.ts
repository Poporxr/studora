import type { Prisma } from "@/app/generated/prisma/client";

export const billingPaymentSelect = {
  id: true, reference: true, amountCents: true, amountKnown: true, currency: true, status: true,
  method: true, channel: true, failureReason: true, gatewayResponse: true,
  paidAt: true, verifiedAt: true, createdAt: true, provider: true,
  plan: { select: { name: true, tier: true } },
  invoice: { select: { invoiceNo: true, pdfUrl: true } },
} satisfies Prisma.PaymentSelect;
