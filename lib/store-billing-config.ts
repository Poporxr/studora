export type StoreProductMapping = { store: "app_store" | "play_store"; productId: string; planSlug: string };

export function getStoreProducts(): StoreProductMapping[] {
  try {
    const value: unknown = JSON.parse(process.env.REVENUECAT_PRODUCTS_JSON ?? "[]");
    if (!Array.isArray(value)) return [];
    const products: StoreProductMapping[] = [];
    for (const item of value) {
      if (!item || !["app_store", "play_store"].includes(item.store) || typeof item.productId !== "string" || !item.productId || typeof item.planSlug !== "string" || !item.planSlug) return [];
      if (products.some((product) => product.store === item.store && product.productId === item.productId)) return [];
      products.push({ store: item.store, productId: item.productId, planSlug: item.planSlug });
    }
    return products;
  } catch { return []; }
}

export function storeBillingConfigured() {
  return Boolean(process.env.REVENUECAT_SECRET_KEY && process.env.REVENUECAT_WEBHOOK_AUTH && getStoreProducts().length);
}
