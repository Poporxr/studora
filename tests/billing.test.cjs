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
