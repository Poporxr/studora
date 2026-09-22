const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function load(file, mocks) {
  const output = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', output)(name => name in mocks ? mocks[name] : require(name), module, module.exports);
  return module.exports;
}

function authModule(user, sync = async () => { throw new Error('Unexpected metadata sync'); }) {
  return load('lib/auth/current-user.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId: 'clerk-user' }), currentUser: async () => { throw new Error('Should not read stale metadata'); } },
    'next/navigation': { redirect: () => { throw new Error('Unexpected redirect'); } },
    react: { cache: fn => fn },
    '@/app/generated/prisma/client': { UserRole: { STUDENT: 'STUDENT' }, UserStatus: { SUSPENDED: 'SUSPENDED', DEACTIVATED: 'DEACTIVATED' } },
    '@/lib/prisma': { user: { findUnique: async () => user } },
    '@/lib/auth/sync-clerk-user': { AuthSyncConflictError: class extends Error {}, syncClerkUser: sync },
  });
}

test('university change does not restart completed onboarding when department is cleared', async () => {
  const user = { id: 'student', role: 'STUDENT', onboardingDone: true, studentProfile: { universityId: 'new-university', departmentId: null } };
  const auth = authModule(user);
  assert.equal(auth.isStudentOnboardingComplete(user), true);
  assert.equal(await auth.requireStudentUser(), user);
});

test('new students and accounts without a university still need onboarding', () => {
  const auth = authModule(null);
  assert.equal(auth.isStudentOnboardingComplete({ onboardingDone: false, studentProfile: { universityId: 'university', departmentId: 'department' } }), false);
  assert.equal(auth.isStudentOnboardingComplete({ onboardingDone: true, studentProfile: null }), false);
  assert.equal(auth.isStudentOnboardingComplete({ onboardingDone: true, studentProfile: { universityId: null } }), false);
});

function academicActions(currentUniversity) {
  const writes = [];
  const actions = load('app/(student)/student/settings/university/actions.ts', {
    'next/cache': { revalidatePath: () => {} },
    '@/lib/auth/current-user': { requireStudentUser: async () => ({ id: 'student', studentProfile: { id: 'profile', universityId: currentUniversity, departmentId: 'old-department' } }) },
    '@/lib/redis': { rateLimit: async () => ({ allowed: true }), invalidateCacheScopes: async () => {} },
    '@/lib/prisma': {
      institution: { findFirst: async ({ where }) => ({ id: where.id }) },
      academicTerm: { findFirst: async () => ({ id: 'new-term' }) },
      studentProfile: { update: async ({ data }) => { writes.push(data); } },
    },
  });
  return { ...actions, writes };
}

test('changing university clears dependent fields and continues in department settings', async () => {
  const actions = academicActions('00000000-0000-4000-8000-000000000001');
  const result = await actions.saveAcademicSelection('institution', '00000000-0000-4000-8000-000000000002');
  assert.equal(result.error, null);
  assert.equal(result.nextPath, '/student/settings/university/department');
  assert.equal(actions.writes[0].departmentId, null);
  assert.equal(actions.writes[0].facultyId, null);
  assert.equal(actions.writes[0].currentTermId, 'new-term');
});

test('selecting the same university preserves the department', async () => {
  const id = '00000000-0000-4000-8000-000000000001';
  const actions = academicActions(id);
  const result = await actions.saveAcademicSelection('institution', id);
  assert.equal(result.nextPath, '/student/settings/university');
  assert.equal(Object.hasOwn(actions.writes[0], 'departmentId'), false);
});
