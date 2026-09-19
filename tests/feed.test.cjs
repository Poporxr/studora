const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const enums = {
  ResourceStatus: { APPROVED: 'APPROVED' }, UserStatus: { ACTIVE: 'ACTIVE' },
  ResourceVisibility: { PUBLIC: 'PUBLIC', STUDENTS_ONLY: 'STUDENTS_ONLY', COURSE_ONLY: 'COURSE_ONLY' },
  EnrollmentStatus: { ACTIVE: 'ACTIVE' }, PostKind: { TEXT: 'TEXT', POLL: 'POLL', QUIZ: 'QUIZ' }, ResourceType: {},
};
function load(file, mocks = {}) {
  const compiled = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(name => {
    if (name in mocks) return mocks[name];
    if (name === '@/app/generated/prisma/client') return enums;
    if (name.startsWith('@/')) throw Error(`Missing mock ${name}`);
    return require(name);
  }, module, module.exports);
  return module.exports;
}

function matches(row, where) {
  return Object.entries(where).every(([key, value]) => {
    if (key === 'AND') return (Array.isArray(value) ? value : [value]).every(x => matches(row, x));
    if (key === 'OR') return value.some(x => matches(row, x));
    const actual = row[key];
    if (value === null || typeof value !== 'object') return actual === value;
    if (value instanceof Date) return actual?.getTime() === value.getTime();
    if ('in' in value) return value.in.includes(actual);
    if ('notIn' in value) return !value.notIn.includes(actual);
    if ('lt' in value) return actual < value.lt;
    if ('lte' in value) return actual <= value.lte;
    if ('none' in value) return !(actual ?? []).some(x => matches(x, value.none));
    if ('some' in value) return (actual ?? []).some(x => matches(x, value.some));
    return actual != null && matches(actual, value);
  });
}

test('publication eligibility excludes scheduled, removed, inactive-course and suspended-author content', () => {
  const { publishedResourceWhere } = load('lib/resource-eligibility.ts');
  const now = new Date('2026-09-14T12:00:00Z');
  const row = { deletedAt: null, status: 'APPROVED', publishedAt: now, courseId: null, authorId: null };
  const where = publishedResourceWhere(now);
  assert.equal(matches(row, where), true);
  for (const change of [
    { deletedAt: now }, { status: 'DRAFT' }, { publishedAt: new Date(now.getTime() + 1) },
    { courseId: 'c', course: { isActive: false, deletedAt: null } },
    { authorId: 'a', author: { status: 'SUSPENDED', deletedAt: null } },
  ]) assert.equal(matches({ ...row, ...change }, where), false);
});

test('course-only visibility requires enrollment in that exact course', () => {
  const { resourceVisibilityWhere } = load('lib/resource-eligibility.ts');
  const row = { visibility: 'COURSE_ONLY', courseId: 'c1' };
  assert.equal(matches(row, resourceVisibilityWhere()), false);
  assert.equal(matches(row, resourceVisibilityWhere(['c2'])), false);
  assert.equal(matches(row, resourceVisibilityWhere(['c1'])), true);
  assert.equal(matches({ visibility: 'PUBLIC' }, resourceVisibilityWhere()), true);
});

test('cursor works after its boundary post is deleted and orders equal timestamps by ID', async () => {
  const { encodeFeedCursor, feedCursorWhere, isFeedCursor } = load('lib/feed-cursor.ts', {
    '@/lib/prisma': { __esModule: true, default: { resource: { findUnique: () => { throw Error('Must not look up new cursor'); } } } },
  });
  const date = new Date('2026-09-14T12:00:00Z');
  const boundary = { id: '00000000-0000-0000-0000-000000000002', createdAt: date };
  const cursor = encodeFeedCursor(boundary);
  assert.equal(isFeedCursor(cursor), true);
  const where = await feedCursorWhere(cursor);
  assert.equal(matches(boundary, where), false);
  assert.equal(matches({ ...boundary, id: '00000000-0000-0000-0000-000000000001' }, where), true);
  assert.equal(matches({ ...boundary, createdAt: new Date(date.getTime() - 1) }, where), true);
  assert.equal(matches({ ...boundary, createdAt: new Date(date.getTime() + 1) }, where), false);
  for (const bad of ['garbage', 'v1.NaN.' + boundary.id, cursor + '.extra']) assert.equal(isFeedCursor(bad), false);
});

test('legacy UUID cursors resolve to the same chronological boundary', async () => {
  const boundary = { id: '00000000-0000-0000-0000-000000000002', createdAt: new Date() };
  const { feedCursorWhere, encodeFeedCursor } = load('lib/feed-cursor.ts', {
    '@/lib/prisma': { __esModule: true, default: { resource: { findUnique: async () => boundary } } },
  });
  assert.deepEqual(await feedCursorWhere(boundary.id), await feedCursorWhere(encodeFeedCursor(boundary)));
});

test('For You boosts enrolled material without letting raw popularity overwhelm it', () => {
  const { rankForYouPage } = load('lib/feed-ranking.ts');
  const now = Date.now();
  const base = { authorId: null, courseId: null, course: null, createdAt: new Date(now), publishedAt: null, bookmarkCount: 0, downloadCount: 0, reactionCount: 0 };
  const items = [
    { ...base, id: 'popular', reactionCount: 1_000_000 },
    { ...base, id: 'enrolled', courseId: 'c', course: { departmentId: 'd', levelId: 'l' } },
    { ...base, id: 'neutral' },
  ];
  const ranked = rankForYouPage(items, { courseIds: ['c'], departmentId: 'd', levelId: 'l' }, now);
  assert.equal(ranked[0].id, 'enrolled');
  assert.deepEqual(new Set(ranked.map(x => x.id)), new Set(items.map(x => x.id)));
  assert.equal(items[0].id, 'popular');
});

test('ranking separates adjacent authors when alternatives exist', () => {
  const { rankForYouPage } = load('lib/feed-ranking.ts');
  const base = { courseId: null, course: null, createdAt: new Date(), publishedAt: null, bookmarkCount: 0, downloadCount: 0, reactionCount: 0 };
  const result = rankForYouPage([{ ...base, id: '3', authorId: 'a' }, { ...base, id: '2', authorId: 'a' }, { ...base, id: '1', authorId: 'b' }], { courseIds: [] });
  assert.deepEqual(result.map(x => x.authorId), ['a', 'b', 'a']);
});

function cacheHarness() {
  const values = new Map();
  let failVersion = false;
  const redis = {
    get: async key => { if (failVersion && key.startsWith('studora:cache:v:')) throw Error('Version unavailable'); return values.get(key) ?? null; },
    set: async (key, value) => values.set(key, value),
    incr: async key => { values.set(key, Number(values.get(key) ?? 0) + 1); },
  };
  const oldUrl = process.env.UPSTASH_REDIS_REST_URL, oldToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  let api;
  try {
    process.env.UPSTASH_REDIS_REST_URL = 'https://example.invalid';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'mock';
    api = load('lib/redis.ts', { '@upstash/redis': { Redis: class { constructor() { return redis; } } } });
  } finally {
    if (oldUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = oldUrl;
    if (oldToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = oldToken;
  }
  return { ...api, failVersion: () => { failVersion = true; } };
}

test('follow cache invalidation affects its owner, while content invalidation affects everyone', async () => {
  const api = cacheHarness();
  let reads = 0;
  const get = ownerId => api.cachedJson({ scope: 'mobile-search', ownerId, key: 'people:query', ttlSeconds: 45, getFresh: async () => ++reads });
  const a = await get('a'), b = await get('b');
  await api.invalidateCacheScopes(['mobile-search'], 'a');
  assert.notEqual(await get('a'), a);
  assert.equal(await get('b'), b);
  await api.invalidateCacheScopes(['mobile-search']);
  assert.notEqual(await get('b'), b);
});

test('a version read outage fetches fresh data instead of serving an old cache generation', async () => {
  const api = cacheHarness();
  let reads = 0;
  const get = () => api.cachedJson({ scope: 'student-home', key: 'feed', ttlSeconds: 45, getFresh: async () => ++reads });
  assert.equal(await get(), 1);
  api.failVersion();
  const originalError = console.error;
  console.error = () => {};
  try { assert.equal(await get(), 2); } finally { console.error = originalError; }
});

function mobileFeedHarness(rows, seen = []) {
  const db = {
    resource: { findMany: async ({ where, take }) => rows.filter(row => matches(row, where)).sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id)).slice(0, take) },
    studentProfile: { findUnique: async () => null },
    postBookmark: { findMany: async () => [] }, resourceBookmark: { findMany: async () => [] },
    pollVote: { findMany: async () => [] }, quizPostAnswer: { findMany: async () => [] },
  };
  const cursor = load('lib/feed-cursor.ts', { '@/lib/prisma': { __esModule: true, default: db } });
  return load('lib/mobile-home-feed.ts', {
    '@/lib/prisma': { __esModule: true, default: db },
    '@/lib/resource-eligibility': load('lib/resource-eligibility.ts'),
    '@/lib/feed-cursor': cursor,
    '@/lib/feed-ranking': load('lib/feed-ranking.ts'),
    '@/lib/student-home-feed': { getStudentFeedSeenResourceIds: async () => seen },
    '@/convex/_generated/api': { api: {} },
    '@/lib/profile-images': { getLatestProfileImageUrls: async () => new Map(), getResolvedProfileImageUrl: () => null },
    '@/lib/mobile-subscription-badge': { getProSubscriptionBadgeUserIds: async () => new Set() },
    '@/lib/user-verifications': { getApprovedVerificationUserIds: async () => new Set() },
  });
}

function resource(index, overrides = {}) {
  return {
    id: `00000000-0000-0000-0000-${String(index).padStart(12, '0')}`, kind: 'TEXT',
    status: 'APPROVED', deletedAt: null, visibility: 'PUBLIC', universityId: 'university',
    authorId: null, author: null, courseId: null, course: null,
    publishedAt: null, createdAt: new Date(1700000000000 + index),
    views: [], notInterestedUsers: [], files: [],
    bookmarkCount: 0, downloadCount: 0, reactionCount: 0, commentCount: 0, viewCount: 7,
    _count: { bookmarks: 0, views: 2 }, ...overrides,
  };
}

test('mobile feed pages retain every eligible resource across a deleted boundary', async () => {
  const rows = Array.from({ length: 23 }, (_, i) => resource(i + 1));
  const { getMobileHomeFeedPage } = mobileFeedHarness(rows);
  const args = { userId: 'viewer', tab: 'for-you', limit: 10 };
  const first = await getMobileHomeFeedPage(args);
  assert.equal(first.items.length, 10);
  assert.equal(first.items[0].stats.views, 7); // The stored counter already includes preview views.
  rows.splice(rows.findIndex(row => row.id === first.items.at(-1).id), 1);
  const second = await getMobileHomeFeedPage({ ...args, cursor: first.nextCursor });
  const third = await getMobileHomeFeedPage({ ...args, cursor: second.nextCursor });
  const ids = [...first.items, ...second.items, ...third.items].map(x => x.id);
  assert.equal(new Set(ids).size, 23);
  assert.equal(third.nextCursor, null);
});

test('seen/dismissed filters apply to discovery, while own history remains available', async () => {
  const row = resource(1, { authorId: 'viewer', author: { id: 'viewer', status: 'ACTIVE', deletedAt: null } });
  const { getMobileHomeFeedPage } = mobileFeedHarness([row], [row.id]);
  assert.equal((await getMobileHomeFeedPage({ userId: 'viewer', tab: 'for-you' })).items.length, 0);
  assert.equal((await getMobileHomeFeedPage({ userId: 'viewer', tab: 'for-you', scope: 'older' })).items.length, 1);
  assert.equal((await getMobileHomeFeedPage({ userId: 'viewer', tab: 'user-posts', authorId: 'viewer' })).items.length, 1);
  row.notInterestedUsers = [{ userId: 'viewer' }];
  assert.equal((await getMobileHomeFeedPage({ userId: 'viewer', tab: 'for-you', scope: 'older' })).items.length, 0);
});

test('University cannot fall back to a global feed without a university', async () => {
  const { getMobileHomeFeedPage } = mobileFeedHarness([resource(1)]);
  const page = await getMobileHomeFeedPage({ userId: 'viewer', tab: 'university' });
  assert.deepEqual(page.items, []);
});

test('web discovery can retain opened posts without changing mobile defaults or dismissal rules', async () => {
  const row = resource(1, { views: [{ userId: 'viewer' }] });
  const { getMobileHomeFeedPage } = mobileFeedHarness([row]);
  assert.equal((await getMobileHomeFeedPage({ userId: 'viewer', tab: 'for-you' })).items.length, 0);
  assert.equal((await getMobileHomeFeedPage({ userId: 'viewer', tab: 'for-you', excludeOpenedResources: false })).items.length, 1);
  row.notInterestedUsers = [{ userId: 'viewer' }];
  assert.equal((await getMobileHomeFeedPage({ userId: 'viewer', tab: 'for-you', excludeOpenedResources: false })).items.length, 0);
});

function webFeedHarness(getMobileHomeFeedPage, redis = null) {
  return load('lib/student-home-feed.ts', {
    '@/lib/mobile-home-feed': { getMobileHomeFeedPage },
    '@/lib/auth/current-user': {},
    '@/lib/prisma': {},
    '@/lib/redis': { redis },
    '@/lib/resource-eligibility': load('lib/resource-eligibility.ts'),
    '@/lib/student-resource-access': {},
    '@/lib/feed-impressions': {},
    '@/lib/feed-cursor': {},
    '@/convex/_generated/api': { api: {} },
    '@/lib/profile-images': { getResolvedProfileImageUrl: () => null },
    '@/lib/user-verifications': {},
  });
}

test('empty fresh web feed falls back to older posts with the shared cursor, previews, and viewer state', async () => {
  const calls = [];
  const previewPages = [{ pageNumber: 1, imageUrl: 'https://example.invalid/page.webp', width: 210, height: 297 }];
  const item = resource(1, {
    title: 'Course notes', description: 'Study material', tags: [],
    university: { name: 'University', shortName: 'UNI' },
    files: [{ mimeType: 'application/pdf', url: 'https://example.invalid/notes.pdf', uploadedDocument: { previewPages } }],
    stats: { likes: 17, comments: 3 }, viewerLiked: true, viewerBookmarked: true,
  });
  const { getStudentHomeFeedPage } = webFeedHarness(async (args) => {
    calls.push(args);
    return { scope: args.scope, items: args.scope === 'fresh' ? [] : [item], nextCursor: args.scope === 'fresh' ? null : 'older-cursor' };
  });
  const page = await getStudentHomeFeedPage({ context: { userId: 'viewer', studentUniversityId: 'university' }, tab: 'for-you' });
  assert.deepEqual(calls.map(call => call.scope), ['fresh', 'older']);
  assert.equal(calls[0].seenWindowMs, 24 * 60 * 60 * 1000);
  assert.equal(calls[0].excludeOpenedResources, false);
  assert.equal(page.showingOlder, true);
  assert.equal(page.nextCursor, 'older-cursor');
  assert.equal(page.items[0].likes, '17');
  assert.equal(page.items[0].viewerLiked, true);
  assert.equal(page.items[0].viewerBookmarked, true);
  assert.deepEqual(page.items[0].previewPages, previewPages);
  assert.equal(page.items[0].thumbnailUrl, null); // Never try to render a PDF URL as an image.
});

test('older pagination preserves its cursor and university scope without retrying the fresh stream', async () => {
  const calls = [];
  const { getStudentHomeFeedPage } = webFeedHarness(async (args) => {
    calls.push(args);
    return { scope: args.scope, items: [], nextCursor: null };
  });
  const context = { userId: 'viewer', studentUniversityId: 'university' };
  const page = await getStudentHomeFeedPage({ context, tab: 'my-university', includeSeen: true, cursor: 'older-cursor' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].tab, 'university');
  assert.equal(calls[0].studentUniversityId, 'university');
  assert.equal(calls[0].cursor, 'older-cursor');
  assert.equal(page.showingOlder, true);
  calls.length = 0;
  await getStudentHomeFeedPage({ context, tab: 'for-you', cursor: 'fresh-cursor' });
  assert.equal(calls.length, 1); // Do not restart pagination from inside an exhausted fresh page.
  assert.equal(calls[0].scope, 'fresh');
});

test('web recent impressions use a one-day window while default retention remains thirty days', async () => {
  const scores = [];
  const { getStudentFeedSeenResourceIds } = webFeedHarness(null, { zrange: async (_key, since) => { scores.push(since); return []; } });
  const now = Date.now();
  await getStudentFeedSeenResourceIds('viewer', 24 * 60 * 60 * 1000);
  await getStudentFeedSeenResourceIds('viewer');
  assert.ok(Math.abs(scores[0] - (now - 86400000)) < 1000);
  assert.ok(Math.abs(scores[1] - (now - 30 * 86400000)) < 1000);
});
