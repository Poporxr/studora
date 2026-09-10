const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function load(file, db, extras = {}) {
  const compiled = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  const mocks = {
    '@/lib/prisma': { __esModule: true, default: db },
    '@/lib/mobile-auth': { requireMobileActiveUser: async () => ({ userId: 'clerk' }) },
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    ...extras,
  };
  new Function('require', 'module', 'exports', compiled)(name => {
    if (name in mocks) return mocks[name];
    if (name.startsWith('@/')) throw Error(`Missing mock ${name}`);
    return require(name);
  }, module, module.exports);
  return module.exports;
}

test('changing universities resets dependent fields and accepts an explicitly selected department', async () => {
  for (const includeDepartment of [false, true]) {
    let saved;
    const db = {
      user: { findFirst: async () => ({ id: 'u', studentProfile: { id: 'p', universityId: 'old' } }) },
      institution: { findFirst: async () => ({ id: 'new' }) },
      department: { findFirst: async () => ({ id: 'd', facultyId: 'f' }) },
      academicTerm: { findFirst: async () => ({ id: 'term' }) },
      universityDepartment: { upsert: async () => ({}) },
      studentProfile: { update: async ({ data }) => { saved = data; } },
    };
    db.$transaction = fn => fn(db);
    const { PATCH } = load('app/api/mobile/me/academic/route.ts', db);
    const response = await PATCH(new Request('http://localhost/api/mobile/me/academic', {
      method: 'PATCH', body: JSON.stringify({ institutionId: 'new', ...(includeDepartment ? { departmentId: 'd' } : {}) }),
    }));
    assert.equal(response.status, 200);
    assert.equal(saved.universityId, 'new');
    assert.equal(saved.currentTermId, 'term');
    assert.equal(saved.departmentId, includeDepartment ? 'd' : null);
    assert.equal(saved.facultyId, includeDepartment ? 'f' : null);
    assert.equal(saved.semester, null);
  }
});

test('Clerk recovery preserves an existing Settings profile despite stale metadata', async () => {
  const existing = { id: 'p', universityId: 'new', departmentId: 'new-department' };
  const { syncStudentProfile } = load('lib/auth/sync-clerk-user.ts', {
    studentProfile: { findUnique: async () => existing },
  }, {
    '@/app/generated/prisma/client': { Prisma: {}, UserRole: {} },
    '@/lib/student-content-policy': {},
  });
  assert.equal(await syncStudentProfile({ userId: 'u', universityId: 'old', matricNumber: 'old', createOnly: true }), existing);
});

test('course requests use the saved university, include other departments, and cannot reuse HTTP cache', async () => {
  let selected;
  const { GET } = load('app/api/mobile/courses/route.ts', {
    user: { findFirst: async () => ({ id: 'u', studentProfile: { universityId: 'new', departmentId: 'd' } }) },
    academicLevel: { findMany: async () => [] },
    course: { findMany: async ({ where }) => {
      selected = where;
      return [{ id: 'c', code: 'GST101', title: 'General Studies', departmentId: null }];
    } },
  }, {
    '@/lib/mobile-auth': { requireMobileAuth: async () => ({ userId: 'clerk' }) },
    '@/lib/api-rate-limit': { checkApiRateLimit: async () => null },
  });
  const response = await GET(new Request('http://localhost/api/mobile/courses'));
  assert.equal(selected.universityId, 'new');
  assert.equal(selected.departmentId, undefined);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal((await response.json()).courses[0].id, 'c');
});
