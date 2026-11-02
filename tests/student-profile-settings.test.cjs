const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

function load(file, mocks = {}) {
  const code = ts.transpileModule(
    fs.readFileSync(path.join(__dirname, "..", file), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    },
  ).outputText;
  const module = { exports: {} };
  new Function("require", "module", "exports", code)(
    (name) => (name in mocks ? mocks[name] : require(name)),
    module,
    module.exports,
  );
  return module.exports;
}

const policy = load("lib/student-content-policy.ts");
const schema = load("app/(student)/student/settings/edit/schema.ts", {
  "@/lib/student-content-policy": policy,
});
const idle = { status: "idle", message: "" };

function profileAction({
  duplicate = false,
  rejected = false,
  userError = null,
} = {}) {
  const writes = [];
  const user = {
    id: "viewer",
    firstName: "Ada",
    lastName: "",
    username: "ada",
    studentProfile: { id: "profile", bio: "Old bio" },
  };
  const { updatePersonalProfile } = load(
    "app/(student)/student/profile/edit/actions.ts",
    {
      "@aws-sdk/client-s3": {
        S3Client: class {
          async send() {}
        },
        PutObjectCommand: class {},
      },
      "next/cache": { revalidatePath() {} },
      "next/navigation": {
        unstable_rethrow(error) {
          if (error === userError && userError) throw error;
        },
      },
      "@/app/generated/prisma/client": {
        Prisma: { PrismaClientKnownRequestError: class extends Error {} },
        UploadedDocumentPurpose: { PROFILE_IMAGE: "PROFILE_IMAGE" },
        UploadedDocumentProcessingStatus: { PENDING: "PENDING" },
      },
      "@/lib/auth/current-user": {
        requireStudentUser: async () => {
          if (userError) throw userError;
          return user;
        },
      },
      "@/lib/moderation/reviews": {
        moderateProfileImageCandidate: async () =>
          rejected
            ? { approved: false, reason: "Internal provider detail" }
            : { approved: true, url: "https://example.test/photo.png" },
      },
      "@/lib/prisma": {
        user: {
          findFirst: async () => (duplicate ? { id: "other" } : null),
          update: async (args) => {
            writes.push(args);
          },
        },
        studentProfile: {
          update: async (args) => {
            writes.push(args);
          },
        },
        uploadedDocument: {
          create: async () => ({
            id: "image",
            url: "https://example.test/photo.png",
          }),
        },
        $transaction: async (operations) => Promise.all(operations),
      },
      "@/lib/redis": { invalidateCacheScopes: async () => {} },
      "../../settings/edit/schema": schema,
    },
  );
  return { updatePersonalProfile, writes };
}

function form(payload) {
  const data = new FormData();
  data.set("payload", JSON.stringify(payload));
  return data;
}

test("bio saves independently even when an unrelated legacy name is empty", async () => {
  const { updatePersonalProfile, writes } = profileAction();
  const state = await updatePersonalProfile(
    idle,
    form({ bio: "  I study computer science.  " }),
  );
  assert.equal(state.status, "success");
  assert.deepEqual(writes, [
    { where: { id: "profile" }, data: { bio: "I study computer science." } },
  ]);
});

test("invalid or unknown profile fields do not write data", async () => {
  for (const payload of [
    { firstName: "" },
    { username: "bad handle" },
    { role: "ADMIN" },
  ]) {
    const { updatePersonalProfile, writes } = profileAction();
    assert.equal(
      (await updatePersonalProfile(idle, form(payload))).status,
      "error",
    );
    assert.equal(writes.length, 0);
  }
});

test("duplicate usernames produce a field error without changing the profile", async () => {
  const { updatePersonalProfile, writes } = profileAction({ duplicate: true });
  const state = await updatePersonalProfile(
    idle,
    form({ username: "another" }),
  );
  assert.equal(state.status, "error");
  assert.match(state.fieldErrors.username, /already taken/);
  assert.equal(writes.length, 0);
});

test("unchanged profile values are a no-op", async () => {
  const { updatePersonalProfile, writes } = profileAction();
  assert.equal(
    (await updatePersonalProfile(idle, form({ bio: "Old bio" }))).status,
    "idle",
  );
  assert.equal(writes.length, 0);
});

test("authentication redirects escape the profile action", async () => {
  const redirect = new Error("NEXT_REDIRECT");
  const { updatePersonalProfile, writes } = profileAction({
    userError: redirect,
  });
  await assert.rejects(
    updatePersonalProfile(idle, form({ bio: "New bio" })),
    (error) => error === redirect,
  );
  assert.equal(writes.length, 0);
});

test("a rejected photo is an error and never claims a successful profile update", async () => {
  const vars = {
    R2_ACCESS_KEY_ID: "test",
    R2_SECRET_ACCESS_KEY: "test",
    S3_API_ENDPOINT_URL: "https://example.test",
    R2_BUCKET_NAME: "test",
    R2_PUBLIC_BASE_URL: "https://example.test",
  };
  const original = {};
  for (const key of Object.keys(vars)) {
    original[key] = process.env[key];
    process.env[key] = vars[key];
  }
  try {
    const { updatePersonalProfile, writes } = profileAction({ rejected: true });
    const data = form({});
    data.set(
      "profileImage",
      new File(["test"], "avatar.png", { type: "image/png" }),
    );
    const state = await updatePersonalProfile(idle, data);
    assert.equal(state.status, "error");
    assert.match(state.fieldErrors.profileImage, /could not be approved/);
    assert.doesNotMatch(state.message, /Internal provider/);
    assert.equal(writes.length, 0);
  } finally {
    for (const key of Object.keys(vars)) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  }
});

test("chat summary uses only the signed-in account and returns counts without message content", async () => {
  const oldUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.test";
  try {
    let requested;
    const { GET } = load("app/api/student/chats/summary/route.ts", {
      "next/server": {
        NextResponse: { json: (body, init) => Response.json(body, init) },
      },
      "convex/browser": {
        ConvexHttpClient: class {
          async query(_query, args) {
            requested = args;
            return [
              { unreadCount: 8, lastMessage: "private" },
              { unreadCount: 0 },
              { unreadCount: 1 },
            ];
          }
        },
      },
      "@/convex/_generated/api": {
        api: { conversations: { listForUser: "list" } },
      },
      "@/lib/auth/current-user": {
        requireStudentUser: async () => ({ id: "signed-in-viewer" }),
      },
    });
    const response = await GET(
      new Request(
        "http://localhost/api/student/chats/summary?userId=someone-else",
      ),
    );
    assert.deepEqual(requested, { userId: "signed-in-viewer" });
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    assert.deepEqual(await response.json(), { unreadChats: 2, totalChats: 3 });
  } finally {
    if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_CONVEX_URL;
    else process.env.NEXT_PUBLIC_CONVEX_URL = oldUrl;
  }
});

test("chat authentication failure cannot query another account", async () => {
  let queried = false;
  const { GET } = load("app/api/student/chats/summary/route.ts", {
    "next/server": {},
    "convex/browser": {
      ConvexHttpClient: class {
        async query() {
          queried = true;
        }
      },
    },
    "@/convex/_generated/api": {},
    "@/lib/auth/current-user": {
      requireStudentUser: async () => {
        throw new Error("Unauthenticated");
      },
    },
  });
  await assert.rejects(GET(), /Unauthenticated/);
  assert.equal(queried, false);
});

test("chat outages return an explicit error instead of a misleading zero count", async () => {
  const oldUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const oldError = console.error;
  process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.test";
  console.error = () => {};
  try {
    const { GET } = load("app/api/student/chats/summary/route.ts", {
      "next/server": { NextResponse: { json: (body, init) => Response.json(body, init) } },
      "convex/browser": { ConvexHttpClient: class { async query() { throw new Error("Service unavailable"); } } },
      "@/convex/_generated/api": { api: { conversations: { listForUser: "list" } } },
      "@/lib/auth/current-user": { requireStudentUser: async () => ({ id: "viewer" }) },
    });
    const response = await GET();
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    const body = await response.json();
    assert.match(body.error, /try again/i);
    assert.equal(body.unreadChats, undefined);
  } finally {
    console.error = oldError;
    if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_CONVEX_URL;
    else process.env.NEXT_PUBLIC_CONVEX_URL = oldUrl;
  }
});
