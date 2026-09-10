# Billing rollout and recovery

## Implemented contract

`GET /api/mobile/me/billing` returns API version 3. Existing fields remain; it adds
`billingSubscriptions`, `restartPlanSlug`, `pendingPayment`, and
`checkoutReservation`. Payment records add `provider` and `amountKnown`.
The mobile adapter still reads older responses; native purchase initiation
requires v3 so it cannot bypass the server reservation.

- `active` / `trialing`: access through the provider's billing period.
- `ending`: renewal is off; access continues through the paid end date.
- `past_due`: payment requires attention. Paystack receives Studora's five-day
  grace window, anchored to the period end. Store grace uses the store's date.
- `free`: no currently entitled subscription. Uncanceled expired Paystack
  mandates remain visible in Billing so customers can stop or restart them.
- A pending payment or store reservation blocks competing checkout. Unknown
  payment results never become failures just because time has elapsed.
- Restarting a missed Paystack renewal stops the old mandate first and ends its
  remaining grace access. A new period starts only after payment verification.
- App-initiated native purchases reserve under the same user lock as Paystack.
  External store purchases/renewals cannot be prevented by this lock. Overlapping
  subscriptions are displayed with management links; no automatic refund occurs.

## Deploy in this order

1. Run `npm run check:billing -- --database` against the intended environment.
   The checker prints presence/readiness, never credential values.
2. Apply the additive schema with `npx prisma db push`, then `npx prisma generate`.
   Do not use `--accept-data-loss` or reset. Required changes are the store provider
   enum values, Payment retry fields and `amountKnown`, and the checkout reservation
   table. No migration file is required.
3. Configure the server values below, register provider webhooks, and deploy the
   backend before shipping the updated app. The new Prisma queries need the new
   database fields; deploying code alone is insufficient.
4. Build the mobile app with its public RevenueCat SDK keys. Native billing is
   unavailable in Expo Go. An internal build may use Paystack; a store build uses
   native purchases.
5. Run backend and mobile `npm run test:billing`, focused lint and TypeScript,
   then exercise the provider sandbox flows below on installed iOS/Android builds.

## Configuration

Server-only values: `DATABASE_URL`, `PAYSTACK_SECRET_KEY`, `CRON_SECRET`,
`REVENUECAT_SECRET_KEY` (API v1 subscriber-read capability),
`REVENUECAT_WEBHOOK_AUTH` (exact Authorization header configured in RevenueCat),
and `REVENUECAT_PRODUCTS_JSON`.

Example product mapping shape, using actual configured store product IDs:

```json
[
  { "store": "app_store", "productId": "YOUR_APPLE_PRODUCT_ID", "planSlug": "pro-monthly" },
  { "store": "play_store", "productId": "YOUR_GOOGLE_PRODUCT_ID", "planSlug": "pro-monthly" }
]
```

Each mapping must resolve to the intended paid Plan; unavailable mappings fail
closed. Historical mappings must remain so existing subscribers can restore.
Enable `REVENUECAT_ALLOW_SANDBOX=true` only for an environment intentionally
accepting sandbox purchases. Production rejects sandbox events by default.

Mobile build values: `EXPO_PUBLIC_REVENUECAT_IOS_KEY`,
`EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`, and `EXPO_PUBLIC_BILLING_CHANNEL` (`store`
for store distribution, `internal` for the authorized internal Paystack flow).
Never place a RevenueCat secret key in a mobile/public variable.

Register `/api/webhooks/paystack` for subscription and transaction events,
including `subscription.not_renew`, `subscription.disable`, `subscription.create`,
`charge.success`, `invoice.payment_failed`, and `invoice.update`.
Register `/api/webhooks/revenuecat` for all lifecycle events, purchases, renewals,
refunds and transfers. Configure Apple/Google server notifications in RevenueCat.

The recovery schedule in `vercel.json` runs daily during the 06:00–06:59 UTC
window (07:00–07:59 in Nigeria), compatible with Vercel Hobby. All four configured
jobs run once per day. Webhooks and checkout verification still process payments
as they arrive; this job is the fallback for missed events and pending payments.
An eligible recovery attempt may wait until the next daily run, and a backlog can
take additional runs. For faster recovery, configure a separate authenticated
scheduler or use Vercel Pro/Enterprise before changing this entry to every 15 minutes.
All cron requests require `Authorization: Bearer <CRON_SECRET>`.

## Recovery and limitations

- Paystack verification uses bounded batches and retry backoff, rotating failures
  behind other eligible payments. Network errors remain pending. Use Check payment
  status, then support if unresolved. Support must verify the transaction in
  Paystack before resolving an uncertain payment; never clear it solely by age.
- Store history comes from authenticated RevenueCat purchase/renewal events.
  Missing prices show **Amount unavailable**, never the catalogue price or zero
  as a claimed charge. Store receipts remain with Apple/Google. History preceding
  webhook setup requires replay/backfill from provider events; subscriber snapshots
  alone do not contain the full transaction ledger.
- RevenueCat events are recorded in `WebhookEvent` with errors and attempts.
  Redelivery is idempotent by store transaction. Delayed purchase events cannot
  undo a later refund. Refund reversals are handled separately.
- Restores refresh entitlement from RevenueCat. Unknown/deferred checkouts keep
  their reservation; only the initiating SDK's explicit cancellation or verified
  access clears it automatically. If the app dies before opening the store or a
  cancellation cannot be delivered, support must verify the store state before
  removing that user's reservation. Do not delete reservations on a timer.
- Expiry cleanup and entitlement checks run under the user lock. Existing
  unlimited Sage sessions get the free retention window only when no other
  subscription grants access. Repeated delivery does not extend that window.

## Required provider/device verification

Test initial purchase, renewal, cancellation before expiry, grace expiry,
restart after a failed Paystack renewal, duplicate/out-of-order webhooks,
store refund/reversal, restore/transfer, concurrent web/mobile checkout,
browser dismissal, delayed confirmation, and app termination during purchase.
Check Billing history, effective Sage access and profile badge after each.

References: [Paystack subscriptions](https://paystack.com/docs/payments/subscriptions/),
[RevenueCat event fields](https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields),
[Vercel cron limits](https://vercel.com/docs/cron-jobs/usage-and-pricing).
