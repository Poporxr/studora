const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, mocks = {}) {
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'setTimeout', code)(name => name in mocks ? mocks[name] : require(name), mod, mod.exports, callback => callback());
  return mod.exports;
}
const enums = load('app/generated/prisma/enums.ts');
function matches(row, where = {}) {
  return Object.entries(where).every(([key, value]) => {
    if (key === 'OR') return value.some(part => matches(row, part));
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      if ('in' in value) return value.in.includes(row[key]);
      if ('not' in value) return row[key] !== value.not;
      if ('lte' in value) return row[key] != null && row[key] <= value.lte;
      if ('lt' in value) return row[key] != null && row[key] < value.lt;
    }
    return row[key] === value;
  });
}
function setup({ channel = 'EMAIL', size = 2, failEmail = false, waitlist = false, status = 'QUEUED' } = {}) {
  const message = { id: 'message', title: 'News', body: 'Hello students', type: 'ANNOUNCEMENT', channel, audience: waitlist ? 'WAITLIST' : 'ALL_STUDENTS', status, deletedAt: null, scheduledFor: null, sendingStartedAt: null };
  const makeRow = (i, data = {}) => ({ id: `r${i}`, messageId: message.id, recipientEmail: `s${i}@example.com`, recipientUserId: `u${i}`, status: 'PENDING', deliveredAt: null, emailSentAt: null, emailFailedAt: null, readAt: null, pushSentAt: null, pushFailedAt: null, ...data });
  const rows = waitlist ? [] : Array.from({ length: size }, (_, i) => makeRow(i));
  const calls = { email: [], inApp: [], push: [], queue: [], waitlist: [] };
  const state = { failEmail };
  const db = {
    adminMessage: {
      findMany: async ({ where, take }) => matches(message, where) ? [message].slice(0, take) : [],
      updateMany: async ({ where, data }) => { if (!matches(message, where)) return { count: 0 }; Object.assign(message, data); return { count: 1 }; },
      update: async ({ data }) => Object.assign(message, data),
    },
    adminMessageRecipient: {
      count: async ({ where }) => rows.filter(row => matches(row, where)).length,
      findMany: async ({ where, take }) => rows.filter(row => matches(row, where)).slice(0, take).map(row => ({ ...row })),
      update: async ({ where, data }) => Object.assign(rows.find(row => row.id === where.id), data),
      createMany: async ({ data }) => { data.forEach((entry, i) => rows.push(makeRow(i, entry))); return { count: data.length }; },
    },
    notification: { findFirst: async () => null },
    waitlistSignup: { findMany: async input => { calls.waitlist.push(input); return [{ email: 'waitlist@example.com' }]; } },
  };
  const { dispatchDueAdminMessages } = load('lib/admin-message-dispatcher.ts', {
    '@/app/generated/prisma/client': enums, '@/lib/prisma': db,
    '@/lib/admin-message-jobs': { enqueueAdminMessage: async id => { calls.queue.push(id); return { queued: true }; } },
    '@/lib/email/send-admin-message-email': { sendAdminMessageEmail: async input => { calls.email.push(input); if (state.failEmail) throw new Error('Provider rejected email'); } },
    '@/lib/mobile-push-notifications': { sendPushNotificationToUser: async input => { calls.push.push(input); return { sent: 1, failed: 0 }; } },
    '@/lib/student-notification-delivery': { createStudentNotification: async input => { calls.inApp.push(input); return {}; } },
  });
  return { run: dispatchDueAdminMessages, message, rows, calls, state };
}

test('unfinished batches requeue and continue until all recipients finish', async () => {
  const s = setup({ size: 3 });
  await s.run({ recipientBatchSize: 2 });
  assert.equal(s.message.status, 'QUEUED');
  assert.equal(s.message.emailSentCount, 2);
  assert.equal(s.calls.queue.length, 1);
  await s.run({ recipientBatchSize: 2 });
  assert.equal(s.message.status, 'SENT');
  assert.equal(s.calls.email.length, 3);
  assert.equal(new Set(s.calls.email.map(row => row.idempotencyKey)).size, 3);
});

test('email failures preserve successful channels and retry only the missing email', async () => {
  const s = setup({ channel: 'BOTH', size: 1, failEmail: true });
  await s.run();
  assert.equal(s.message.status, 'FAILED');
  assert.equal(s.message.deliveredCount, 1);
  assert.equal(s.message.emailFailedCount, 1);
  assert.equal(s.rows[0].failureReason, 'Provider rejected email');
  s.state.failEmail = false;
  s.message.status = 'QUEUED'; s.rows[0].status = 'PENDING';
  await s.run();
  assert.equal(s.calls.inApp.length, 1);
  assert.equal(s.calls.push.length, 1);
  assert.equal(s.calls.email.length, 2);
  assert.equal(s.message.emailFailedCount, 0);
  assert.equal(s.message.status, 'SENT');
});

test('waitlist delivery resolves opted-in emails without requiring student accounts', async () => {
  const s = setup({ waitlist: true });
  await s.run();
  assert.deepEqual(s.calls.waitlist[0].where, { newsletterOptIn: true });
  assert.equal(s.rows[0].recipientUserId, null);
  assert.equal(s.calls.email[0].recipientEmail, 'waitlist@example.com');
});

test('future schedules and active workers are not dispatched; stale workers recover', async () => {
  const s = setup({ status: 'SCHEDULED' });
  s.message.scheduledFor = new Date(Date.now() + 60_000);
  assert.equal((await s.run()).messagesProcessed, 0);
  s.message.status = 'SENDING'; s.message.sendingStartedAt = new Date();
  assert.equal((await s.run()).messagesProcessed, 0);
  s.message.sendingStartedAt = new Date(Date.now() - 16 * 60_000);
  assert.equal((await s.run()).messagesProcessed, 1);
  assert.equal(s.message.status, 'SENT');
});

test('read recipients count as completed, and partial failures are not marked sent', async () => {
  const s = setup();
  s.rows[0].status = 'READ'; s.rows[0].deliveredAt = new Date();
  s.rows[1].status = 'FAILED'; s.rows[1].emailFailedAt = new Date();
  await s.run();
  assert.equal(s.message.status, 'FAILED');
  assert.equal(s.calls.email.length, 0);
});

test('create action estimates the real waitlist count instead of zero', async () => {
  let created;
  const db = {
    waitlistSignup: { count: async ({ where }) => { assert.deepEqual(where, { newsletterOptIn: true }); return 26; } },
    adminMessage: { create: async ({ data }) => { created = data; return { id: 'new' }; } },
    auditLog: { create: async () => {} },
  };
  db.$transaction = async fn => fn(db);
  const { createAdminMessage } = load('app/(admin)/admin/updates/actions.ts', {
    'next/cache': { revalidatePath() {} }, 'next/server': { after() {} }, 'next/navigation': { unstable_rethrow() {} },
    '@/lib/admin-message-dispatcher': {}, '@/lib/admin-message-jobs': {},
    '@/lib/admin-email-config': { getAdminEmailSetupIssue: () => null },
    '@/app/generated/prisma/client': enums, '@/lib/prisma': db,
    '@/lib/auth/current-user': { requireAdminUser: async () => ({ id: 'admin' }) },
  });
  const form = new FormData();
  for (const [key, value] of Object.entries({ title: 'Waitlist news', body: 'Welcome to Studora', audience: 'WAITLIST', channel: 'EMAIL', type: 'ANNOUNCEMENT', submitIntent: 'draft' })) form.set(key, value);
  await createAdminMessage(form);
  assert.equal(created.estimatedRecipientCount, 26);
});

test('QStash publishes scheduled delivery in UTC and immediate continuation with a short delay', async t => {
  const previous = { ...process.env };
  t.after(() => { process.env = previous; });
  Object.assign(process.env, { QSTASH_TOKEN: 'test', QSTASH_CURRENT_SIGNING_KEY: 'test', QSTASH_NEXT_SIGNING_KEY: 'test', APP_BASE_URL: 'https://studora.example' });
  const calls = [];
  const { enqueueAdminMessage } = load('lib/admin-message-jobs.ts', {
    '@upstash/qstash': { Client: class { async publishJSON(input) { calls.push(input); } } },
  });
  const time = new Date('2026-11-05T10:00:00Z');
  assert.equal((await enqueueAdminMessage('message', time)).queued, true);
  assert.equal(calls[0].notBefore, time.getTime() / 1000);
  assert.equal(calls[0].url, 'https://studora.example/api/qstash/admin-messages');
  assert.deepEqual(calls[0].body, { messageId: 'message' });
  await enqueueAdminMessage('message');
  assert.equal(calls[1].delay, 2);
  assert.equal(calls[1].notBefore, undefined);
  process.env.APP_BASE_URL = 'http://localhost:3000';
  assert.equal((await enqueueAdminMessage('message')).queued, false);
  assert.equal(calls.length, 2);
  delete process.env.QSTASH_TOKEN;
  assert.equal((await enqueueAdminMessage('message')).queued, false);
});
