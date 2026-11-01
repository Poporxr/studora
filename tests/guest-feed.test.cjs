const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { test } = require("node:test");
const ts = require("typescript");

test("guest feed allows general student previews, excludes course-only content and removes private URLs", async () => {
  const source = fs.readFileSync("lib/student-home-feed.ts", "utf8");
  const ast = ts.createSourceFile("feed.ts", source, ts.ScriptTarget.Latest, true);
  const fn = ast.statements.find((node) => ts.isFunctionDeclaration(node) && node.name?.text === "getGuestHomeFeed");
  let query;
  const published = { deletedAt: null, status: "APPROVED" };
  const context = vm.createContext({
    exports: {},
    ResourceVisibility: { PUBLIC: "PUBLIC", STUDENTS_ONLY: "STUDENTS_ONLY" },
    resourceInclude: {},
    publishedResourceWhere: () => published,
    prisma: { resource: { findMany: async (args) => {
      query = args;
      return [{ author: { email: "private@example.com" } }];
    } } },
    mapResources: ({ resources }) => {
      assert.equal(resources[0].author.email, "");
      return [{ id: "post", href: "/student/post/post", fileUrl: "https://private.example/document.pdf", previewPages: [{ imageUrl: "https://public.example/preview.jpg" }] }];
    },
  });
  vm.runInContext(ts.transpileModule(fn.getText(ast), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, context);
  const items = await context.exports.getGuestHomeFeed("course-id");
  assert.equal(query.take, 12);
  assert.equal(query.orderBy[0].kind, "asc");
  const schema = fs.readFileSync("prisma/schema.prisma", "utf8");
  assert.match(schema, /enum PostKind\s*\{\s*RESOURCE\b/);
  assert.equal(query.where.courseId, "course-id");
  assert.equal(query.where.AND[0], published);
  assert.deepEqual(Array.from(query.where.AND[1].visibility.in), ["PUBLIC", "STUDENTS_ONLY"]);
  assert.equal(items[0].fileUrl, "/login");
  assert.equal(items[0].previewPages[0].imageUrl, "https://public.example/preview.jpg");
  assert.equal(items[0].guestAuthHref, "/login?redirect_url=%2Fstudent%2Fpost%2Fpost");
});
