const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const enums = Object.fromEntries(['PaymentProvider', 'PaymentStatus', 'SubscriptionStatus', 'PaymentMethod', 'UpdateType'].map(name => [name, Object.fromEntries(['APPLE','GOOGLE','PAYSTACK','MANUAL','ACTIVE','TRIALING','PAST_DUE','EXPIRED','CANCELED','PENDING','SUCCESSFUL','FAILED','REFUNDED','CARD','BANK_TRANSFER','USSD','OTHER','GENERAL'].map(value => [value,value]))]));
function load(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  const localRequire = name => {
    if (name in dependencies) return dependencies[name];
    if (name === '@/app/generated/prisma/client') return enums;
    if (name.startsWith('@/')) throw new Error(`Unmocked dependency: ${name}`);
    return require(name);
  };
  new Function('require', 'module', 'exports', compiled)(localRequire, module, module.exports);
  return module.exports;
}
const mockDefault = value => ({ __esModule: true, default: value });

function paystackFixture({ linked = false, providerCode = 'SUB_new', existing = true } = {}) {
  const rows = existing ? [{ id: 'sub', userId: 'user', planId: 'plus', provider: 'PAYSTACK', providerSubscriptionId: null, status: 'ACTIVE', canceledAt: null }] : [];
  const payment = { id: 'payment', reference: 'ref', userId: 'user', provider: 'PAYSTACK', status: 'PENDING', subscriptionId: linked ? 'sub' : null,
    amountCents: 250000, currency: 'NGN', plan: { id: 'plus', name: 'Plus', interval: 'MONTHLY', providerPriceId: 'PLN_plus' }, user: { email: 'user@example.test' } };
  const matches = (row, where) => Object.entries(where).every(([key, value]) => {
    if (key === 'OR') return value.some(condition => matches(row, condition));
    if (value && typeof value === 'object' && 'in' in value) return value.in.includes(row[key]);
    return row[key] === value;
  });
  let invoices = 0;
  const db = database({
    payment: {
      findUnique: async () => ({ ...payment }),
      updateMany: async ({ where, data }) => {
        if (where.status.notIn.includes(payment.status)) return { count: 0 };
        Object.assign(payment, data); return { count: 1 };
      },
      update: async ({ data }) => Object.assign(payment, data),
    },
    subscription: {
      findFirst: async ({ where }) => rows.find(row => matches(row, where)) ?? null,
      findUnique: async ({ where }) => rows.find(row => row.id === where.id) ?? null,
      findMany: async ({ where, take }) => rows.filter(row => matches(row, where)).slice(0, take),
      create: async ({ data }) => { const row = { id: `created-${rows.length}`, canceledAt: null, ...data }; rows.push(row); return row; },
      update: async ({ where, data }) => { const row = rows.find(row => row.id === where.id); Object.assign(row, Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined))); return row; },
    },
    invoice: { upsert: async () => { invoices++; } },
  });
  const provider = {
    verifyTransaction: async () => ({ status: 'success', reference: 'ref', amount: 250000, currency: 'NGN', plan: 'PLN_plus', subscription: providerCode, paid_at: '2026-09-16T12:00:00Z', customer: { email: 'user@example.test', customer_code: 'CUS_user' } }),
    fetchSubscription: async () => ({ status: 'active', next_payment_date: '2026-10-16T12:00:00Z' }),
  };
  const { completePaystackSubscriptionPayment: finalize } = load('lib/paystack-finalize.ts', {
    '@/lib/prisma': mockDefault(db), '@/lib/paystack': provider,
    '@/lib/auth/sync-clerk-user': { toInputJson: value => value },
    '@/lib/email/send-subscription-payment-email': { sendSubscriptionPaymentEmail: async () => {} },
    '@/lib/billing-period': load('lib/billing-period.ts'),
    '@/lib/student-notification-delivery': { createStudentNotification: async () => {} },
  });
  return { finalize, rows, payment, db, provider, invoices: () => invoices };
}

test('verification reuses the local subscription when the provider code arrives later', async () => {
  for (const linked of [false, true]) {
    const fixture = paystackFixture({ linked });
    const result = await fixture.finalize('ref');
    assert.equal(result.subscriptionId, 'sub');
    assert.equal(fixture.rows.length, 1);
    assert.equal(fixture.rows[0].providerSubscriptionId, 'SUB_new');
  }
});

test('concurrent callback, webhook and recovery finalize a payment only once', async () => {
  const fixture = paystackFixture({ existing: false });
  const results = await Promise.all(Array.from({ length: 3 }, () => fixture.finalize('ref')));
  assert.equal(results.filter(result => result.status === 'success').length, 1);
  assert.equal(fixture.rows.length, 1);
  assert.equal(fixture.invoices(), 1);
  assert.equal((await fixture.finalize('ref')).status, 'already_successful');
});

test('linked renewal without a provider code reuses its subscription', async () => {
  const fixture = paystackFixture({ linked: true, providerCode: null });
  fixture.rows[0].providerSubscriptionId = 'SUB_existing';
  assert.equal((await fixture.finalize('ref')).subscriptionId, 'sub');
  assert.equal(fixture.rows.length, 1);
  assert.equal(fixture.rows[0].providerSubscriptionId, 'SUB_existing');
});

test('replacement checkout preserves the previous canceled mandate as history', async () => {
  const fixture = paystackFixture();
  fixture.rows[0].providerSubscriptionId = 'SUB_old';
  fixture.rows[0].status = 'CANCELED';
  await fixture.finalize('ref');
  assert.equal(fixture.rows.length, 2);
  assert.equal(fixture.rows[0].providerSubscriptionId, 'SUB_old');
  assert.equal(fixture.rows[1].providerSubscriptionId, 'SUB_new');
});

test('verification rejects a linked subscription belonging to a different mandate', async () => {
  const fixture = paystackFixture({ linked: true });
  fixture.rows[0].providerSubscriptionId = 'SUB_other';
  await assert.rejects(fixture.finalize('ref'), /does not match/);
  assert.equal(fixture.rows.length, 1);
});

test('subscription webhooks arriving before or alongside verification never create another row', async () => {
  const fixture = paystackFixture({ existing: false, providerCode: null });
  const events = new Map();
  fixture.db.user = { findUnique: async () => ({ id: 'user' }) };
  fixture.db.plan = { findFirst: async () => ({ id: 'plus' }) };
  fixture.db.webhookEvent = {
    findUnique: async ({ where }) => events.get(where.provider_externalId.externalId) ?? null,
    upsert: async ({ where, create, update }) => {
      const key = where.provider_externalId.externalId;
      events.set(key, events.has(key) ? { ...events.get(key), ...update } : create);
    },
  };
  let locks = 0;
  fixture.db.$executeRaw = async () => { locks++; };
  const { POST } = load('app/api/webhooks/paystack/route.ts', {
    'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
    '@/lib/prisma': mockDefault(fixture.db), '@/lib/paystack': fixture.provider,
    '@/lib/paystack-finalize': { completePaystackSubscriptionPayment: fixture.finalize },
    '@/lib/auth/sync-clerk-user': { toInputJson: value => value },
    '@/lib/subscription-downgrade': { applySageDowngradeGracePeriodForUser: async () => {} },
  });
  const previousSecret = process.env.PAYSTACK_SECRET_KEY;
  process.env.PAYSTACK_SECRET_KEY = 'test-only-secret';
  const body = JSON.stringify({ event: 'subscription.create', data: { subscription_code: 'SUB_new', customer: { email: 'user@example.test' }, plan: { plan_code: 'PLN_plus' } } });
  const send = () => POST({ text: async () => body, headers: { get: () => require('node:crypto').createHmac('sha512', 'test-only-secret').update(body).digest('hex') } });
  try {
    assert.equal((await send()).status, 500);
    assert.equal(fixture.rows.length, 0);
    assert.equal(locks, 1, 'webhook linking takes the same user lock as verification');
    await fixture.finalize('ref');
    const results = await Promise.all([send(), send(), fixture.finalize('ref')]);
    assert.equal(results[0].status, 200);
    assert.equal(results[1].status, 200);
    assert.equal(fixture.rows.length, 1);
    assert.equal(fixture.rows[0].providerSubscriptionId, 'SUB_new');
    assert.equal((await send()).body.duplicate, true);
  } finally {
    if (previousSecret === undefined) delete process.env.PAYSTACK_SECRET_KEY;
    else process.env.PAYSTACK_SECRET_KEY = previousSecret;
  }
});
function database(tables) {
  const db = { ...tables, $executeRaw: async () => 1 };
  let queue = Promise.resolve();
  db.$transaction = fn => {
    const next = queue.then(() => fn(db));
    queue = next.catch(() => {});
    return next;
  };
  return db;
}
const policy = load('lib/subscription-policy.ts');

test('Paystack month-end fallback matches the provider schedule', () => {
  const { billingPeriodEnd } = load('lib/billing-period.ts');
  assert.equal(billingPeriodEnd('MONTHLY', new Date('2026-08-31T12:00:00Z')).toISOString(), '2026-09-28T12:00:00.000Z');
  assert.equal(billingPeriodEnd('monthly', new Date('2026-01-15T12:00:00Z')).toISOString(), '2026-02-15T12:00:00.000Z');
  assert.equal(billingPeriodEnd('YEARLY', new Date('2024-02-29T12:00:00Z')).toISOString(), '2025-02-28T12:00:00.000Z');
});

test('cancellation preserves paid access and Paystack grace uses the period end', () => {
  const subscription = { status: 'ACTIVE', canceledAt: null, provider: 'PAYSTACK', currentPeriodEnd: new Date('2026-09-10T00:00:00Z') };
  assert.equal(policy.subscriptionAccessUntil(subscription).toISOString(), '2026-09-15T00:00:00.000Z');
  assert.equal(policy.subscriptionState(subscription, new Date('2026-09-11')), 'past_due');
  assert.equal(policy.subscriptionAccessUntil({ ...subscription, canceledAt: new Date() }).toISOString(), '2026-09-10T00:00:00.000Z');
  assert.equal(policy.subscriptionState({ ...subscription, canceledAt: new Date() }), 'ending');
  assert.equal(policy.subscriptionAccessUntil({ ...subscription, provider: 'APPLE', status: 'PAST_DUE' }).toISOString(), '2026-09-10T00:00:00.000Z');
});

test('an in-flight store reservation blocks both another store and Paystack checkout', async () => {
  let reservation = null;
  let payments = 0;
  const db = database({
    subscription: { findFirst: async () => null, findMany: async () => [] },
    payment: { findFirst: async () => null, create: async () => { payments++; } },
    billingCheckoutReservation: { findUnique: async () => reservation, create: async ({ data }) => (reservation = { id: 'reserved', ...data }) },
  });
  const checkout = load('lib/billing-checkout.ts', { '@/lib/prisma': mockDefault(db), '@/lib/subscription-policy': policy, '@/lib/paystack': {} });
  const results = await Promise.allSettled([checkout.reserveStoreCheckout('user', 'plus', 'APPLE'), checkout.reserveStoreCheckout('user', 'plus', 'GOOGLE')]);
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  await assert.rejects(checkout.reserveBillingCheckout('user', { id: 'plus', priceCents: 250000, currency: 'NGN' }), /store checkout/i);
  assert.equal(payments, 0);
});

test('missed renewal disables the old mandate before reserving replacement payment', async () => {
  const calls = [];
  const db = database({
    subscription: { findMany: async () => [{ id: 'sub', planId: 'plus', provider: 'PAYSTACK', currentPeriodEnd: new Date('2020-01-01'), providerSubscriptionId: 'SUB_old', canceledAt: null }], update: async () => calls.push('local-cancel') },
    payment: { findFirst: async () => null, create: async () => { calls.push('reserve'); return {}; } },
    billingCheckoutReservation: { findUnique: async () => null },
  });
  const checkout = load('lib/billing-checkout.ts', { '@/lib/prisma': mockDefault(db), '@/lib/subscription-policy': policy,
    '@/lib/paystack': { fetchSubscription: async () => ({ status: 'active', subscription_code: 'SUB_old', email_token: 'token' }), disableSubscription: async () => calls.push('provider-cancel') } });
  await checkout.reserveBillingCheckout('user', { id: 'plus', priceCents: 250000, currency: 'NGN' });
  assert.deepEqual(calls, ['provider-cancel','local-cancel','reserve']);
});

const event = { id: 'evt', type: 'INITIAL_PURCHASE', store: 'APP_STORE', product_id: 'plus', transaction_id: 'tx', purchased_at_ms: 1700000000000, event_timestamp_ms: 1700000000001, price_in_purchased_currency: 24.99, currency: 'USD', environment: 'PRODUCTION' };
function paymentModule(db) {
  return load('lib/store-payment-events.ts', { '@/lib/prisma': mockDefault(db), '@/lib/store-billing-config': { getStoreProducts: () => [{ store: 'app_store', productId: 'plus', planSlug: 'plus' }] }, '@/lib/auth/sync-clerk-user': { toInputJson: value => value } });
}
test('store payment amounts are provider amounts, including unknown price and refunds', () => {
  const { storePaymentDetails } = paymentModule({});
  assert.equal(storePaymentDetails(event).amountCents, 2499);
  assert.equal(storePaymentDetails({ ...event, currency: null }).amountKnown, false);
  assert.equal(storePaymentDetails({ ...event, price_in_purchased_currency: 0 }).amountKnown, true);
  assert.equal(storePaymentDetails({ ...event, type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', price_in_purchased_currency: -24.99 }).status, 'REFUNDED');
  assert.equal(storePaymentDetails({ ...event, type: 'CANCELLATION', cancel_reason: 'UNSUBSCRIBE' }), null);
});

test('duplicate and out-of-order store events cannot duplicate a charge or undo a refund', async () => {
  let payment = null;
  let creations = 0;
  const db = database({ plan: { findUnique: async () => ({ id: 'plus', tier: 'PRO' }) },
    subscription: { findFirst: async () => ({ id: 'sub' }) },
    payment: { findUnique: async () => payment, upsert: async ({ create, update }) => { if (!payment) { creations++; payment = create; } else payment = { ...payment, ...update }; } } });
  const { recordStorePayment } = paymentModule(db);
  await recordStorePayment('user', event);
  await recordStorePayment('user', event);
  await recordStorePayment('user', { ...event, type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', event_timestamp_ms: event.event_timestamp_ms + 10 });
  await recordStorePayment('user', event);
  assert.equal(creations, 1);
  assert.equal(payment.status, 'REFUNDED');
  await recordStorePayment('user', { ...event, type: 'REFUND_REVERSED', event_timestamp_ms: event.event_timestamp_ms + 20 });
  assert.equal(payment.status, 'SUCCESSFUL');
});

test('store expiry applies retention in the same transaction and clears only confirmed checkout', async () => {
  const calls = [];
  const db = database({ plan: { findUnique: async () => ({ id: 'plus', tier: 'PRO' }) },
    subscription: { findFirst: async () => null, create: async ({ data }) => calls.push(data.status), updateMany: async () => {} },
    billingCheckoutReservation: { deleteMany: async () => calls.push('clear-reservation') } });
  const originalFetch = global.fetch;
  global.fetch = async () => ({ ok: true, json: async () => ({ subscriber: { subscriptions: { plus: { store: 'app_store', purchase_date: '2020-01-01', expires_date: '2020-02-01' } } } }) });
  try {
    const { syncStoreSubscription } = load('lib/store-billing.ts', { '@/lib/prisma': mockDefault(db), '@/lib/subscription-policy': policy,
      '@/lib/store-billing-config': { storeBillingConfigured: () => true, getStoreProducts: () => [{ store: 'app_store', productId: 'plus', planSlug: 'plus' }] },
      '@/lib/subscription-downgrade': { applySageDowngradeGracePeriodForUser: async (id, tx) => { assert.equal(tx, db); calls.push('retention'); } } });
    await syncStoreSubscription('user');
    assert.deepEqual(calls, ['EXPIRED','retention']);
  } finally { global.fetch = originalFetch; }
});

test('Sage cleanup never applies while another subscription still grants access', async () => {
  let writes = 0;
  const db = { subscription: { findFirst: async () => ({ id: 'another-paid-plan' }) }, sageChatSession: { updateMany: async () => writes++ } };
  const { applySageDowngradeGracePeriodForUser } = load('lib/subscription-downgrade.ts', { '@/lib/prisma': mockDefault(db), '@/lib/subscription-policy': policy, '@/lib/sage-retention': { SAGE_FREE_RETENTION_DAYS: 3 } });
  await applySageDowngradeGracePeriodForUser('user', db);
  assert.equal(writes, 0);
});

test('provider outages rotate recovery attempts instead of starving newer pending payments', async () => {
  const old = new Date('2020-01-01');
  const rows = ['first','second','third'].map(reference => ({ id: reference, reference, verificationAttempts: 0, nextVerificationAt: old, status: 'PENDING' }));
  const verified = [];
  const db = { payment: {
    findMany: async ({ take }) => rows.filter(row => row.nextVerificationAt <= new Date()).slice(0,take),
    updateMany: async ({ where, data }) => { Object.assign(rows.find(row => row.id === where.id), data); return { count: 1 }; },
    findUnique: async () => null,
  } };
  const { recoverPendingPaystackPayments } = load('lib/paystack-finalize.ts', {
    '@/lib/prisma': mockDefault(db), '@/lib/paystack': { verifyTransaction: async reference => { verified.push(reference); throw new Error('Provider timeout'); } },
    '@/lib/auth/sync-clerk-user': {}, '@/lib/email/send-subscription-payment-email': {}, '@/lib/billing-period': {}, '@/lib/student-notification-delivery': {},
  });
  await recoverPendingPaystackPayments({ limit: 2 });
  await recoverPendingPaystackPayments({ limit: 2 });
  assert.deepEqual(verified, ['first','second','third']);
  assert.ok(rows.every(row => row.status === 'PENDING'));
});
