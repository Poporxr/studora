const PAYSTACK_API_BASE_URL = "https://api.paystack.co";

export class PaystackApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaystackApiError";
  }
}

function getSecretKey() {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    throw new PaystackApiError("PAYSTACK_SECRET_KEY is not configured.");
  }

  return secretKey;
}

async function paystackRequest<T>(
  path: string,
  init: { method?: "GET" | "POST" | "PUT"; body?: Record<string, unknown> } = {},
): Promise<T> {
  const response = await fetch(`${PAYSTACK_API_BASE_URL}${path}`, {
    method: init.method ?? "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });

  const json = (await response.json().catch(() => null)) as {
    status: boolean;
    message: string;
    data: T;
  } | null;

  if (!response.ok || !json?.status) {
    throw new PaystackApiError(
      json?.message || `Paystack request to ${path} failed (${response.status}).`,
    );
  }

  return json.data;
}

function toPaystackSubunitAmount(priceCents: number) {
  if (!Number.isInteger(priceCents) || priceCents <= 0) {
    throw new PaystackApiError("Invalid Paystack amount.");
  }

  // Studora stores plan prices in minor units (`priceCents`); Paystack expects NGN kobo.
  return priceCents;
}

export type PaystackPlan = {
  id: number;
  plan_code: string;
  name: string;
  amount: number;
  interval: string;
  currency: string;
  send_invoices?: boolean;
  send_sms?: boolean;
};

export async function findPaystackPlanByName(name: string) {
  const plans = await paystackRequest<PaystackPlan[]>(
    `/plan?perPage=100&name=${encodeURIComponent(name)}`,
  );

  return plans.find((plan) => plan.name === name) ?? null;
}

export async function fetchPaystackPlan(planCode: string) {
  return paystackRequest<PaystackPlan>(`/plan/${encodeURIComponent(planCode)}`);
}

export async function updatePaystackPlan({
  planCode,
  name,
  amountCents,
  interval,
  currency = "NGN",
  updateExistingSubscriptions = false,
}: {
  planCode: string;
  name: string;
  amountCents: number;
  interval: "monthly" | "quarterly" | "annually";
  currency?: string;
  updateExistingSubscriptions?: boolean;
}) {
  return paystackRequest<PaystackPlan>(`/plan/${encodeURIComponent(planCode)}`, {
    method: "PUT",
    body: {
      name,
      amount: toPaystackSubunitAmount(amountCents),
      interval,
      currency,
      send_invoices: false,
      send_sms: false,
      update_existing_subscriptions: updateExistingSubscriptions,
    },
  });
}

export async function assertPaystackPlanMatches({
  planCode,
  name,
  amountCents,
  currency,
}: {
  planCode: string;
  name: string;
  amountCents: number;
  currency: string;
}) {
  const paystackPlan = await fetchPaystackPlan(planCode);
  const expectedAmount = toPaystackSubunitAmount(amountCents);

  if (
    paystackPlan.amount !== expectedAmount ||
    paystackPlan.currency !== currency ||
    paystackPlan.name !== name
  ) {
    throw new PaystackApiError(
      `Paystack plan mismatch for ${planCode}. Expected ${name} ${currency} ${expectedAmount}, got ${paystackPlan.name} ${paystackPlan.currency} ${paystackPlan.amount}.`,
    );
  }

  return paystackPlan;
}

export async function createPaystackPlan({
  name,
  amountCents,
  interval,
  currency = "NGN",
}: {
  name: string;
  amountCents: number;
  interval: "monthly" | "quarterly"  | "annually";
  currency?: string;
}) {
  return paystackRequest<PaystackPlan>("/plan", {
    method: "POST",
    body: {
      name,
      amount: toPaystackSubunitAmount(amountCents),
      interval,
      currency,
      send_invoices: false,
      send_sms: false,
    },
  });
}

export type PaystackInitializeTransactionResult = {
  authorization_url: string;
  access_code: string;
  reference: string;
};

export async function initializeTransaction({
  amountCents,
  email,
  planCode,
  reference,
  callbackUrl,
  metadata,
}: {
  amountCents: number;
  email: string;
  planCode: string;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}) {
  return paystackRequest<PaystackInitializeTransactionResult>(
    "/transaction/initialize",
    {
      method: "POST",
      body: {
        amount: toPaystackSubunitAmount(amountCents),
        email,
        plan: planCode,
        reference,
        callback_url: callbackUrl,
        metadata,
      },
    },
  );
}

export type PaystackTransaction = {
  id?: number | string;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  channel?: string | null;
  gateway_response?: string | null;
  paid_at: string | null;
  customer: { email: string; customer_code: string };
  plan?: string | { plan_code: string } | null;
  plan_object?: { plan_code: string } | null;
  subscription?: string | null;
  metadata: Record<string, unknown> | null;
};

export async function verifyTransaction(reference: string) {
  return paystackRequest<PaystackTransaction>(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  );
}

export type PaystackSubscription = {
  subscription_code: string;
  email_token: string;
  status: string;
  next_payment_date: string | null;
};

export async function fetchSubscription(subscriptionIdOrCode: string) {
  return paystackRequest<PaystackSubscription>(
    `/subscription/${encodeURIComponent(subscriptionIdOrCode)}`,
  );
}

export async function disableSubscription({
  code,
  emailToken,
}: {
  code: string;
  emailToken: string;
}) {
  return paystackRequest<{ status: string }>("/subscription/disable", {
    method: "POST",
    body: {
      code,
      token: emailToken,
    },
  });
}

export async function generateSubscriptionManagementLink(code: string) {
  return paystackRequest<{ link: string }>(`/subscription/${encodeURIComponent(code)}/manage/link`);
}
