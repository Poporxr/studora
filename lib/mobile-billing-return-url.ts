export function safeMobileBillingReturnUrl(value: unknown) {
  const fallback = "studoramobile://billing/paystack-return";
  if (typeof value !== "string") return fallback;
  try {
    const url = new URL(value);
    if (url.protocol === "studoramobile:" && url.hostname === "billing" && url.pathname === "/paystack-return" && !url.username && !url.password) return fallback;
    if (process.env.ALLOW_EXPO_GO_CALLBACKS === "true" && ["exp:", "exps:"].includes(url.protocol) && url.pathname === "/--/billing/paystack-return" && !url.username && !url.password) return url.origin === "null" ? url.protocol + "//" + url.host + url.pathname : url.origin + url.pathname;
  } catch { /* Invalid returns fall back to the app's fixed billing route. */ }
  return fallback;
}
