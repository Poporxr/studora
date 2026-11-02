const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

test('an image without a moderation URL cannot be published', async () => {
  const writes = [];
  const mocks = {
    '@/app/generated/prisma/client': { PostKind: { TEXT: 'TEXT' }, ResourceStatus: { PENDING_REVIEW: 'PENDING_REVIEW' } },
    '@/lib/moderation/hive': {},
    '@/lib/moderation/policy': {},
    '@/lib/student-notification-delivery': {},
    '@/lib/prisma': { resource: {
      findUnique: async () => ({ id: 'post', authorId: 'viewer', kind: 'TEXT', files: [{ mimeType: 'image/png', url: '' }] }),
      update: async args => writes.push(args),
    } },
  };
  const output = ts.transpileModule(fs.readFileSync('lib/moderation/reviews.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', output)(name => mocks[name], mod, mod.exports);
  await assert.rejects(mod.exports.moderateResourcePost('post'), /accessible URL/);
  assert.deepEqual(writes[0].data, { publishedAt: null, status: 'PENDING_REVIEW' });
});
