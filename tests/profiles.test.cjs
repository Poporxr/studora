const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");
function load(file, mocks = {}) {
  const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const module = { exports: {} };
  new Function("require", "module", "exports", output)(
    (name) => (name in mocks ? mocks[name] : require(name)),
    module,
    module.exports,
  );
  return module.exports;
}
test("profiles never invent contributor awards and hide upload awards without resource uploads", () => {
  const { getVisibleProfileBadges } = load("lib/student-profile-badges.ts");
  assert.deepEqual(getVisibleProfileBadges([], 100), []);
  const awards = [
    { name: "Top Uploader", kind: "TOP_UPLOADER", isActive: true },
    { name: "Top Contributor", kind: "CUSTOM", isActive: true },
    { name: "Early Supporter", kind: "EARLY_SUPPORTER", isActive: true },
    { name: "Retired badge", kind: "CUSTOM", isActive: false },
  ];
  assert.deepEqual(getVisibleProfileBadges(awards, 0), ["Early Supporter"]);
  assert.deepEqual(getVisibleProfileBadges(awards, 2), [
    "Top Uploader",
    "Top Contributor",
    "Early Supporter",
  ]);
});
test("Posts and Uploads filter in the database before pagination", async () => {
  const source = fs.readFileSync(
    path.join(
      __dirname,
      "../app/(student)/student/user-profile/[profileId]/page.tsx",
    ),
    "utf8",
  );
  const parsed = ts.createSourceFile(
    "profile.tsx",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const declaration = parsed.statements.find(
    (node) => node.name?.text === "getProfileResources",
  );
  const code = ts.transpileModule(declaration.getText(parsed), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const calls = [];
  const getResources = new Function(
    "prisma",
    "PostKind",
    "visibleResourceWhere",
    code + "; return getProfileResources;",
  )(
    {
      resource: {
        findMany: async (options) => {
          calls.push(options);
          return [];
        },
      },
    },
    { RESOURCE: "RESOURCE" },
    { deletedAt: null, status: "APPROVED" },
  );
  await getResources({ authorId: "author" }, "viewer", "Posts", 2);
  await getResources({ authorId: "author" }, "viewer", "Uploads", 1);
  assert.deepEqual(calls[0].where.kind, { not: "RESOURCE" });
  assert.equal(calls[0].skip, 20);
  assert.equal(calls[0].where.authorId, "author");
  assert.equal(calls[1].where.kind, "RESOURCE");
  assert.equal(calls[1].skip, 0);
  assert.equal(calls[1].take, 21);
});
test("connections use the correct relationship direction and hydrate actual follow and Pro state", async () => {
  const person = {
    id: "person",
    firstName: "Ada",
    lastName: "Okafor",
    username: "ada",
    imageUrl: null,
    studentProfile: null,
  };
  const queries = [];
  const { getStudentConnections } = load("lib/student-connections.ts", {
    "@/lib/prisma": {
      follow: {
        findMany: async (query) => {
          queries.push(query);
          if (query.select.followingId) return [{ followingId: "person" }];
          return query.select.following
            ? [{ following: person }]
            : [{ follower: person }];
        },
      },
    },
    "./profile-images": {
      getLatestProfileImageUrls: async () => new Map(),
      getResolvedProfileImageUrl: () => null,
    },
    "./mobile-subscription-badge": {
      getProSubscriptionBadgeUserIds: async () => new Set(["person"]),
    },
    "./user-verifications": {
      getApprovedVerificationUserIds: async () => new Set(),
    },
  });
  const followers = await getStudentConnections(
    "profile",
    "viewer",
    "followers",
    1,
  );
  assert.equal(queries[0].where.followingId, "profile");
  assert.equal(queries[0].where.follower.status, "ACTIVE");
  assert.equal(followers.people[0].following, true);
  assert.equal(followers.people[0].subscriptionBadge, true);
  queries.length = 0;
  await getStudentConnections("profile", "viewer", "following", 2);
  assert.equal(queries[0].where.followerId, "profile");
  assert.equal(queries[0].skip, 30);
});
