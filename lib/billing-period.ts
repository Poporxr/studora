export function billingPeriodEnd(interval: string, startedAt: Date) {
  const normalized = interval.toUpperCase();
  const months = normalized === "YEARLY" ? 12 : normalized === "TERMLY" ? 3 : 1;
  const result = new Date(startedAt);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  // Paystack moves monthly subscriptions created on the 29th–31st to the
  // 28th. Prefer next_payment_date from Paystack whenever it is available.
  result.setUTCDate(Math.min(day, months === 1 ? 28 : lastDay));
  return result;
}
