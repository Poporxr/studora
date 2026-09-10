const { loadEnvConfig } = require('@next/env');
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production', { info() {}, error() {} });

for (const key of ['DATABASE_URL', 'PAYSTACK_SECRET_KEY', 'CRON_SECRET', 'REVENUECAT_SECRET_KEY', 'REVENUECAT_WEBHOOK_AUTH']) {
  console.log(`${key}: ${process.env[key] ? 'present' : 'MISSING'}`);
}
let mappings = [];
try {
  const value = JSON.parse(process.env.REVENUECAT_PRODUCTS_JSON || '[]');
  if (Array.isArray(value)) mappings = value;
} catch { /* Report invalid without exposing values. */ }
const validMappings = mappings.length > 0 && mappings.every(item => item && ['app_store','play_store'].includes(item.store) && typeof item.productId === 'string' && item.productId && typeof item.planSlug === 'string' && item.planSlug);
console.log(`REVENUECAT_PRODUCTS_JSON: ${validMappings ? `${mappings.length} mappings` : 'MISSING or invalid'}`);
console.log(`Sandbox purchases: ${process.env.REVENUECAT_ALLOW_SANDBOX === 'true' ? 'enabled' : 'disabled'}`);

if (process.argv.includes('--database')) {
  const { Client } = require('pg');
  const db = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000, statement_timeout: 10000 });
  (async () => {
    try {
      await db.connect();
      const result = await db.query("SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid=pg_enum.enumtypid WHERE typname='PaymentProvider'");
      console.log(`Database store providers: ${['APPLE','GOOGLE'].every(value => result.rows.some(row => row.enumlabel === value)) ? 'ready' : 'schema update required'}`);
      const fields = await db.query("SELECT column_name FROM information_schema.columns WHERE table_name='Payment' AND column_name IN ('verificationAttempts','nextVerificationAt','amountKnown')");
      const reservation = await db.query("SELECT to_regclass('public.\"BillingCheckoutReservation\"') IS NOT NULL AS ready");
      console.log(`Database billing fields: ${fields.rowCount === 3 && reservation.rows[0].ready ? 'ready' : 'schema update required'}`);
      if (validMappings) {
        const plans = await db.query('SELECT slug FROM "Plan" WHERE slug = ANY($1::text[]) AND "isActive" = true AND tier <> \'FREE\'', [mappings.map(item => item.planSlug)]);
        console.log(`Mapped active plans: ${mappings.every(item => plans.rows.some(plan => plan.slug === item.planSlug)) ? 'ready' : 'one or more plans unavailable'}`);
      }
    } catch (error) {
      console.log(`Database check failed (${error.code || error.name}). Connection details and credentials were not printed.`);
      process.exitCode = 1;
    } finally { await db.end(); }
  })();
}
