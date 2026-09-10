export function billingPeriodEnd(interval: string, startedAt: Date) {
  const months = interval === "YEARLY" ? 12 : interval === "TERMLY" ? 3 : 1;
  const result = new Date(startedAt);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}
