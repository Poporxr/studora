const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function setup(accessible = true) {
  const writes = [];
  const mocks = {
    'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
    '@/lib/auth/current-user': { requireStudentUser: async () => ({ id: 'viewer' }) },
    '@/lib/prisma': { resourceNotInterested: { upsert: async data => writes.push(data) } },
    '@/lib/redis': { rateLimit: async () => ({ allowed: true }), invalidateCacheScopes: async () => {} },
    '@/lib/student-resource-access': { getAccessibleStudentResource: async () => accessible ? { id: 'post' } : null },
  };
  const output = ts.transpileModule(fs.readFileSync('app/api/student/feed/actions/not-interested/route.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', output)(name => mocks[name], mod, mod.exports);
  return { post: mod.exports.POST, writes };
}

test('not interested persists for the signed-in viewer', async () => {
  const { post, writes } = setup();
  assert.equal((await post({ json: async () => ({ resourceId: 'post' }) })).status, 200);
  assert.deepEqual(writes[0].create, { userId: 'viewer', resourceId: 'post' });
});

test('not interested rejects inaccessible posts and missing ids', async () => {
  const { post, writes } = setup(false);
  assert.equal((await post({ json: async () => ({ resourceId: 'private' }) })).status, 404);
  assert.equal((await post({ json: async () => ({}) })).status, 400);
  assert.equal(writes.length, 0);
});
