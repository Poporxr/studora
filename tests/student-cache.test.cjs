const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { test } = require("node:test");
const ts = require("typescript");

const root = "app/(student)/student/";

function loadCache() {
  let now = 1_000_000;
  const entries = new Map();
  const storage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
  const context = vm.createContext({
    exports: {}, window: { sessionStorage: storage },
    Date: { now: () => now },
  });
  const source = fs.readFileSync(root + "_components/student-post-transfer.ts", "utf8");
  vm.runInContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, context);

  // Run the actual feed storage functions without loading the UI or network clients.
  const feedSource = fs.readFileSync(root + "home/student-dashboard-feed-client.tsx", "utf8");
  const ast = ts.createSourceFile("feed.tsx", feedSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const names = new Set([
    "feedSessionKeyPrefix", "feedSessionMaxAgeMs", "maxStoredFeedItemsPerTab",
    "emptyFeedState", "getFeedSessionKey", "dedupeFeedItems", "normalizeStoredFeedPage",
    "trimStoredFeedPages", "readStoredFeedSession", "writeStoredFeedSession",
  ]);
  const statements = ast.statements.filter((node) => {
    if (ts.isFunctionDeclaration(node)) return names.has(node.name?.text);
    return ts.isVariableStatement(node) && node.declarationList.declarations.some((entry) => names.has(entry.name.getText(ast)));
  }).map((node) => node.getText(ast)).join("\n");
  vm.runInContext(ts.transpileModule(statements, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText, context);
  return { ...context.exports, context, entries, storage, advance: (ms) => { now += ms; }, now: () => now };
}

test("post and comment snapshots are isolated by account", () => {
  const cache = loadCache();
  cache.writeStudentPostSnapshot({ id: "post", viewerUserId: "alice" });
  cache.writeStudentCommentsSnapshot("post", [{ id: "comment", viewerLiked: true }], "alice");
  assert.equal(cache.readStudentPostSnapshot("post", "alice").viewerUserId, "alice");
  assert.equal(cache.readStudentPostSnapshot("post", "bob"), null);
  assert.equal(cache.readStudentCommentsSnapshot("post", "bob"), null);
  assert.equal(cache.readStudentCommentsSnapshot("post", "alice")[0].viewerLiked, true);
  assert.equal(cache.readStudentPostSnapshot("post", ""), null);
});

test("snapshots expire at 30 seconds and reads do not extend their life", () => {
  const cache = loadCache();
  cache.writeStudentPostSnapshot({ id: "post", viewerUserId: "alice" });
  cache.writeStudentCommentsSnapshot("post", [], "alice");
  cache.advance(29_999);
  assert.ok(cache.readStudentPostSnapshot("post", "alice"));
  cache.advance(1);
  assert.equal(cache.readStudentPostSnapshot("post", "alice"), null);
  assert.equal(cache.readStudentCommentsSnapshot("post", "alice"), null);
});

test("legacy, malformed, future-dated and wrong-viewer snapshots are rejected", () => {
  const cache = loadCache();
  const key = cache.getPostSnapshotKey("post", "alice");
  const post = { id: "post", viewerUserId: "alice" };
  for (const value of [post, { savedAt: cache.now() + 1, value: post }, { savedAt: cache.now(), value: { ...post, viewerUserId: "bob" } }]) {
    cache.storage.setItem(key, JSON.stringify(value));
    assert.equal(cache.readStudentPostSnapshot("post", "alice"), null);
  }
  cache.storage.setItem(key, "invalid json");
  assert.equal(cache.readStudentPostSnapshot("post", "alice"), null);
});

test("eviction bounds snapshot storage and mutations can invalidate only their account", () => {
  const cache = loadCache();
  for (let i = 0; i < 30; i++) cache.writeStudentPostSnapshot({ id: String(i), viewerUserId: "alice" });
  assert.equal(cache.readStudentPostSnapshot("0", "alice"), null);
  assert.ok(cache.readStudentPostSnapshot("29", "alice"));
  for (let i = 0; i < 20; i++) cache.writeStudentCommentsSnapshot(String(i), [], "alice");
  assert.equal(cache.readStudentCommentsSnapshot("0", "alice"), null);
  cache.writeStudentCommentsSnapshot("19", [], "bob");
  cache.clearStudentCommentsSnapshot("19", "alice");
  assert.equal(cache.readStudentCommentsSnapshot("19", "alice"), null);
  assert.ok(cache.readStudentCommentsSnapshot("19", "bob"));
});

test("restricted storage degrades to a cache miss", () => {
  const cache = loadCache();
  cache.context.window.sessionStorage = {
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("quota"); },
    removeItem() { throw new Error("blocked"); },
  };
  assert.doesNotThrow(() => cache.writeStudentPostSnapshot({ id: "post", viewerUserId: "alice" }));
  assert.equal(cache.readStudentPostSnapshot("post", "alice"), null);
  assert.doesNotThrow(() => cache.clearStudentCommentsSnapshot("post", "alice"));
});

test("saving scroll state does not renew feed data age", () => {
  const cache = loadCache();
  const feed = cache.context;
  const page = { fetchedAt: cache.now(), items: [{ id: "post" }], hasFetched: true, status: "ready", nextCursor: "next" };
  const session = { activeFeedTab: "for-you", feedPages: { "for-you": page }, scrollTop: 100 };
  const key = feed.getFeedSessionKey("alice");
  feed.writeStoredFeedSession(key, session);
  cache.advance(599_999);
  feed.writeStoredFeedSession(key, { ...session, scrollTop: 200 });
  assert.equal(feed.readStoredFeedSession(key).feedPages["for-you"].fetchedAt, page.fetchedAt);
  cache.advance(1);
  assert.equal(feed.readStoredFeedSession(key).feedPages["for-you"].hasFetched, false);
  assert.equal(feed.readStoredFeedSession(feed.getFeedSessionKey("bob")), null);
});

test("oversized feed pages refetch instead of keeping a cursor past discarded posts", () => {
  const cache = loadCache();
  const page = { fetchedAt: cache.now(), items: Array.from({ length: 49 }, (_, id) => ({ id: String(id) })), hasFetched: true, nextCursor: "after-49", status: "ready" };
  const normalized = cache.context.normalizeStoredFeedPage(page);
  assert.equal(normalized.hasFetched, false);
  assert.equal(normalized.nextCursor, null);
});
