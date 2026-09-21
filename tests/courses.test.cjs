const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
function load(file, mocks) {
 const output = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
 const module = { exports: {} };
 new Function('require', 'module', 'exports', output)(name => name in mocks ? mocks[name] : require(name), module, module.exports);
 return module.exports;
}
const user = { id: 'student', studentProfile: { id: 'profile', universityId: 'school-a' } };
const auth = { requireStudentUser: async () => user };
test('same course code at two universities only lists the viewer university and preserves database IDs', async () => {
 const candidates = [{ id: 'a', universityId: 'school-a', code: 'DTS303', title: 'School A course', level: null }, { id: 'b', universityId: 'school-b', code: 'DTS303', title: 'School B course', level: null }];
 const { default: Page } = load('app/(student)/student/courses/page.tsx', {
  '@/lib/auth/current-user': auth,
  '@/lib/prisma': { course: { findMany: async ({ where }) => { assert.equal(where.isActive, true); assert.equal(where.deletedAt, null); return candidates.filter(item => item.universityId === where.universityId); } }, academicLevel: { findMany: async () => [] } },
  '../_components/student-courses-client': { StudentCoursesClient: () => null },
 });
 const result = await Page({ searchParams: Promise.resolve({}) });
 assert.deepEqual(result.props.courses.map(item => item.id), ['a']);
 assert.equal(result.props.courses[0].href, '/student/courses/DTS303');
});
function detailMocks(overrides = {}) {
 return {
  '@/app/generated/prisma/client': { ResourceType: { LECTURE_NOTE: 'LECTURE_NOTE', PAST_QUESTION: 'PAST_QUESTION' } },
  '@/lib/auth/current-user': auth,
  '@/lib/prisma': {
   course: { findFirst: async ({ where }) => { assert.equal(where.universityId, 'school-a'); assert.equal(where.code.equals, 'DTS303'); return { id: 'a', code: 'DTS303', title: 'Course', description: null, department: null, level: null }; } },
   resource: { findMany: async () => [], count: async () => 0, groupBy: async () => [], ...overrides },
   user: { findMany: async () => [] },
  },
  '@/lib/student-resource-access': { getStudentCourseIds: async () => ['enrolled'], studentResourceFileProxyUrl: id => '/protected/' + id },
  '@/lib/resource-eligibility': { publishedResourceWhere: () => ({ published: true }), resourceVisibilityWhere: ids => ({ accessibleCourses: ids }) },
  '@/lib/course-code-policy': { normalizeCourseCode: value => value.replace(/[\s_-]/g, '').toUpperCase() },
 };
}
test('detail resolves the same university and ranks top resources with eligibility applied', async () => {
 const data = load('app/(student)/student/_components/student-course-detail-data.ts', detailMocks({ findMany: async ({ where, orderBy, take }) => { assert.equal(where.courseId, 'a'); assert.deepEqual(where.AND, [{ published: true }, { accessibleCourses: ['enrolled'] }]); assert.equal(take, 5); assert.deepEqual(orderBy[0], { bookmarkCount: 'desc' }); return []; } }));
 const course = await data.getStudentCourseDetail('dts 303');
 assert.equal(course.id, 'a');
 assert.deepEqual(course.contributors, []);
});
test('resources clamp stale pages and filter across all eligible records before pagination', async () => {
 let reads = 0;
 const data = load('app/(student)/student/_components/student-course-detail-data.ts', detailMocks({ count: async ({ where }) => { assert.equal(where.type, 'LECTURE_NOTE'); assert.equal(where.OR[0].title.contains, 'trees'); return 21; }, findMany: async ({ where, skip, take }) => { reads++; assert.equal(where.courseId, 'a'); assert.equal(where.type, 'LECTURE_NOTE'); assert.equal(skip, 20); assert.equal(take, 20); return []; } }));
 const result = await data.getStudentCourseResources('DTS303', { page: '9999', type: 'LECTURE_NOTE', q: 'trees' });
 assert.equal(result.page, 2); assert.equal(result.pages, 2); assert.equal(reads, 1);
});
test('post filter selects null resource type rather than silently showing all types', async () => {
 const data = load('app/(student)/student/_components/student-course-detail-data.ts', detailMocks({ count: async ({ where }) => { assert.equal(where.type, null); return 0; } }));
 const result = await data.getStudentCourseResources('DTS303', { type: 'post' });
 assert.equal(result.activeType, 'post');
});
