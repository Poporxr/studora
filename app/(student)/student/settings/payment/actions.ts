"use server";
import { requireStudentUser } from "@/lib/auth/current-user";
import { completePaystackSubscriptionPayment } from "@/lib/paystack-finalize";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";
import { revalidatePath } from "next/cache";
export async function checkPayment(reference: string) {
  const user = await requireStudentUser();
  if (!reference || reference.length > 200) return { error: "Invalid payment reference." };
  const limited = await rateLimit({ key: `studora:ratelimit:web-payment-status:${user.id}`, limit: 20, windowSeconds: 60 });
  if (!limited.allowed) return { error: "Too many payment checks. Please wait a moment." };
  const payment = await prisma.payment.findFirst({ where: { reference, userId: user.id }, select: { status: true, provider: true } });
  if (!payment) return { error: "Payment not found." };
  try {
    if (payment.status === "PENDING" && payment.provider === "PAYSTACK") await completePaystackSubscriptionPayment(reference);
    revalidatePath("/student/settings", "layout");
    return { error: null };
  } catch { return { error: "Couldn't verify this payment. Try again shortly. Don't start another checkout yet." }; }
}
