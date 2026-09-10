import { NextResponse } from "next/server";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { billingPaymentSelect } from "@/lib/billing-payment-data";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export async function GET(request: Request) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;
  const cursor = new URL(request.url).searchParams.get("cursor");
  if (cursor && !/^[0-9a-f-]{36}$/i.test(cursor)) return NextResponse.json({ error: "Invalid cursor." }, { status: 400 });
  if (cursor && !await prisma.payment.findFirst({ where: { id: cursor, userId: user.id }, select: { id: true } })) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  const payments = await prisma.payment.findMany({ where: { userId: user.id }, select: billingPaymentSelect,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 21, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
  return NextResponse.json({ payments: payments.slice(0, 20), nextCursor: payments.length > 20 ? payments[19].id : null }, { headers: { "Cache-Control": "private, no-store" } });
}
