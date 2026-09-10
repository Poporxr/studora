import { NextResponse } from "next/server";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { billingPaymentSelect } from "@/lib/billing-payment-data";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export async function GET(request: Request) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;
  const reference = new URL(request.url).searchParams.get("reference");
  if (!reference || reference.length > 200) return NextResponse.json({ error: "Invalid reference." }, { status: 400 });
  const payment = await prisma.payment.findFirst({ where: { reference, userId: user.id }, select: billingPaymentSelect });
  if (!payment) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  return NextResponse.json({ payment }, { headers: { "Cache-Control": "private, no-store" } });
}
