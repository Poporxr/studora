const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
function load(file, mocks) {
  const output = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', output)(name => name in mocks ? mocks[name] : require(name), module, module.exports);
  return module.exports;
}

const pagination = load('lib/discovery-pagination.ts', {});
function setup() {
  const calls = { resources: [], courses: [], people: [], universities: [] };
  const capture = key => async args => { calls[key].push(args); return []; };
  const api = load('lib/student-search.ts', {
    '@/app/generated/prisma/client': { ResourceType: {}, UserRole: { STUDENT: 'STUDENT' }, UserStatus: { ACTIVE: 'ACTIVE' } },
    '@/lib/auth/current-user': { requireStudentUser: async () => ({ id: 'viewer', studentProfile: { id: 'profile', departmentId: 'department', universityId: 'school-a' } }) },
    '@/lib/prisma': {
      department: { findUnique: async () => ({ code: 'CSC', name: 'Computer Science' }) },
      courseEnrollment: { findMany: async () => [{ courseId: 'enrolled-course' }] },
      resource: { findMany: capture('resources') }, course: { findMany: capture('courses') },
      user: { findMany: capture('people') }, institution: { findMany: capture('universities') },
    },
    '@/lib/profile-images': { getLatestProfileImageUrls: async () => new Map(), getResolvedProfileImageUrl: () => null },
    '@/lib/user-verifications': { getApprovedVerificationUserIds: async () => new Set() },
    '@/lib/resource-eligibility': { publishedResourceWhere: () => ({ published: true }), resourceVisibilityWhere: courseIds => ({ accessibleCourses: courseIds }) },
    '@/lib/discovery-pagination': pagination,
  });
  return { api, calls };
}

test('scroll pagination traverses all scope buckets without losing or repeating results', async () => {
  const scopes = [Array.from({ length: 23 }, (_, i) => `department-${i}`), ['other-university-department'], Array.from({ length: 19 }, (_, i) => `university-${i}`), Array.from({ length: 25 }, (_, i) => `global-${i}`)];
  const results = [];
  let cursor;
  do {
    const page = await pagination.getDiscoveryPage(async (rank, skip, take) => scopes[rank].slice(skip, skip + take), cursor);
    assert.ok(page.items.length <= 16);
    results.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  assert.deepEqual(results, scopes.flat());
  assert.equal(new Set(results).size, results.length);
});
test('pagination handles empty scopes and exact page boundaries', async () => {
  const scopes = [[], Array.from({ length: 16 }, (_, i) => i), [], [16]];
  const read = async (rank, skip, take) => scopes[rank].slice(skip, skip + take);
  const first = await pagination.getDiscoveryPage(read);
  assert.equal(first.nextCursor, '2:0');
  const second = await pagination.getDiscoveryPage(read, first.nextCursor);
  assert.deepEqual(second.items, [16]);
  assert.equal(second.nextCursor, null);
  await assert.rejects(pagination.getDiscoveryPage(read, '9:0'), /Invalid/);
  await assert.rejects(pagination.getDiscoveryPage(read, '0:-1'), /Invalid/);
});
test('global courses rank matching departments first without hard-filtering other universities', async () => {
  const { api, calls } = setup();
  await api.getStudentSearchData('', { category: 'courses' });
  assert.equal(calls.courses.length, 4);
  const scopes = calls.courses.map(call => call.where.AND[0]);
  assert.deepEqual(scopes[0].AND[1], { universityId: 'school-a' });
  assert.deepEqual(scopes[1].AND[1], { NOT: { universityId: 'school-a' } });
  assert.deepEqual(scopes[2].AND[0], { universityId: 'school-a' });
  assert.ok(scopes[3].NOT.OR);
  assert.ok(calls.courses.every(call => !call.where.universityId));
  assert.equal(calls.resources.length, 0);
});
test('coursemate suggestions exclude self and following before pagination; explicit search can find them', async () => {
  const { api, calls } = setup();
  await api.getStudentSearchData('', { category: 'people', excludeFollowing: true });
  assert.ok(calls.people.every(call => call.where.id.not === 'viewer'));
  assert.ok(calls.people.every(call => call.where.followers.none.followerId === 'viewer'));
  calls.people.length = 0;
  await api.getStudentSearchData('Ada', { category: 'people' });
  assert.ok(calls.people.every(call => !call.where.followers));
});
test('every resource scope applies publication and enrolled-course visibility checks', async () => {
  const { api, calls } = setup();
  await api.getStudentSearchData('notes', { category: 'resources', cursor: '1:17' });
  assert.equal(calls.resources[0].skip, 17);
  for (const call of calls.resources) {
    assert.deepEqual(call.where.AND.slice(0, 2), [{ published: true }, { accessibleCourses: ['enrolled-course'] }]);
    assert.ok(call.where.AND.some(clause => clause.kind === 'RESOURCE'));
  }
});
test('my university constrains every content type and trending uses real popularity order', async () => {
  const { api, calls } = setup();
  await api.getStudentSearchData('', { mode: 'university' });
  assert.ok(calls.resources.every(call => call.where.AND.some(clause => clause.universityId === 'school-a')));
  assert.ok(calls.courses.every(call => call.where.universityId === 'school-a'));
  assert.ok(calls.people.every(call => call.where.studentProfile.is.universityId === 'school-a'));
  calls.resources.length = 0;
  await api.getStudentSearchData('', { mode: 'trending', category: 'resources' });
  assert.deepEqual(calls.resources[0].orderBy[0], { viewCount: 'desc' });
});


test('discovery cache isolates viewers and expires saved results', () => {
  const cache = load('lib/student-discovery-cache.ts', {});
  const originalNow = Date.now;
  let now = 1000;
  Date.now = () => now;
  try {
    const data = { resources: [{ id: 'resource' }] };
    cache.writeDiscoveryCache('viewer-a', 'for-you', data);
    assert.equal(cache.readDiscoveryCache('viewer-a', 'for-you'), data);
    assert.equal(cache.readDiscoveryCache('viewer-b', 'for-you'), null);
    now += 120001;
    assert.equal(cache.readDiscoveryCache('viewer-a', 'for-you'), null);
  } finally { Date.now = originalNow; }
});
