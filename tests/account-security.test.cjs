const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, mocks = {}) {
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', code)(name => name in mocks ? mocks[name] : require(name), mod, mod.exports);
  return mod.exports;
}
const policy = load('lib/student-content-policy.ts');
const schema = load('app/(student)/student/settings/edit/schema.ts', { '@/lib/student-content-policy': policy });
function setup() {
  const writes = [];
  const clerkUser = { id: 'clerk', passwordEnabled: true, phoneNumbers: [{ id: 'phone', phoneNumber: '+2348012345678' }], primaryPhoneNumberId: 'phone', emailAddresses: [] };
  const record = name => async value => { writes.push([name, value]); };
  const client = {
    users: { getUser: async () => clerkUser, verifyPassword: record('verify'), updateUser: record('password') },
    emailAddresses: { createEmailAddress: record('email') },
    phoneNumbers: { createPhoneNumber: record('phone'), deletePhoneNumber: record('remove-phone') },
  };
  const { updateAccountSettings } = load('app/(student)/student/settings/edit/actions.ts', {
    '@clerk/nextjs/server': { clerkClient: async () => client },
    'next/cache': { revalidatePath() {} }, 'next/navigation': { unstable_rethrow() {} },
    '@/app/generated/prisma/client': {},
    '@/lib/auth/current-user': { requireStudentUser: async () => ({ id: 'viewer', clerkId: 'clerk', email: 'old@example.com', phone: '+2348012345678' }) },
    '@/lib/auth/sync-clerk-user': { syncClerkUser: async () => ({ id: 'viewer' }) },
    '@/lib/prisma': { user: { update: record('sync-phone') } },
    '@/lib/redis': { invalidateCacheScopes: async () => {} }, './schema': schema,
  });
  return { writes, submit: async (section, payload) => {
    const form = new FormData(); form.set('section', section); form.set('payload', JSON.stringify(payload));
    return updateAccountSettings({ status: 'idle', message: '' }, form);
  } };
}
test('email saves without submitting password or phone edits', async () => {
  const { writes, submit } = setup();
  assert.equal((await submit('email', { email: 'new@example.com', phone: 'invalid', newPassword: 'bad' })).status, 'success');
  assert.deepEqual(writes.map(([name]) => name), ['email']);
});
test('blank phone removes the number independently', async () => {
  const { writes, submit } = setup();
  assert.equal((await submit('phone', { phone: '', email: 'invalid' })).status, 'success');
  assert.equal(writes[0][0], 'remove-phone');
  assert.equal(writes.some(([name]) => name === 'email' || name === 'password'), false);
});
test('password mismatch and unknown sections do not mutate account', async () => {
  const { writes, submit } = setup();
  assert.equal((await submit('password', { currentPassword: 'old', newPassword: 'newpassword', confirmPassword: 'different' })).status, 'error');
  assert.equal((await submit('all', {})).status, 'error');
  assert.equal(writes.length, 0);
});
test('password update verifies current password and signs out other sessions', async () => {
  const { writes, submit } = setup();
  assert.equal((await submit('password', { currentPassword: 'old', newPassword: 'newpassword', confirmPassword: 'newpassword' })).status, 'success');
  assert.deepEqual(writes.map(([name]) => name), ['verify', 'password']);
});
