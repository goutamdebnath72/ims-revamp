// lib/developers.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/developers.test.ts
// The developer reference of IMS (/developers): who may open it, where its link sits, how the deployed route carries the folder, and what the generator wrote (run `npm run docs:api` first for the last part: the built folder is committed so that Vercel serves it).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const route = readFileSync("app/developers/[[...path]]/route.ts", "utf8");
const shared = readFileSync("node_modules/dsp-shared/src/developerDocsRoute.ts", "utf8");
const layout = readFileSync("components/AppLayout.tsx", "utf8");
const cfg = readFileSync("next.config.mjs", "utf8");
const pkg = JSON.parse(readFileSync("package.json", "utf8"));

test("only a signed-in employee is served: the session is asked, a vendor's shared sign-in is refused, an unsigned request gets 401 and no file", () => {
  assert.match(route, /getServerSession\(authOptions\)/);
  assert.match(route, /dsp-shared\/developerDocsRoute/);
  assert.match(route, /!isOutsideAccount\(session\.user\)/);
  assert.match(shared, /signedIn\(\)/);
  assert.match(shared, /, 401\)/);
});

test("a path cannot leave the folder, only known file types are served, and DEV_DOCS_ACCESS=off switches it off (the shared half, pinned here)", () => {
  assert.match(shared, /normalize\(path\.join/);
  assert.match(shared, /rel\.startsWith\("\.\."\)/);
  assert.match(shared, /file\.startsWith\(root \+ sep\)/);
  assert.match(shared, /DEV_DOCS_ACCESS/);
});

test("the route only reads: it exports GET and nothing that writes", () => {
  assert.match(route, /export const GET/);
  assert.doesNotMatch(route + shared, /export (async function|const) (POST|PUT|PATCH|DELETE)/);
});

test("the deployed route carries the folder (outputFileTracingIncludes, with the brackets of the route key escaped)", () => {
  assert.ok(cfg.includes('"/developers/\\\\[\\\\[\\\\.\\\\.\\\\.path\\\\]\\\\]": ["./developer-docs/**/*"]'));
});

test("the account menu has the link, a plain anchor that opens a new tab, and not for a vendor's shared sign-in", () => {
  assert.match(layout, /!isOutsideAccount\(user\) && \(\s*<DropdownMenuItem asChild>\s*<a href="\/developers" target="_blank" rel="noopener noreferrer"/);
});

test("npm run docs:api builds the reference, and the page asks search engines to keep away", () => {
  assert.equal(pkg.scripts["docs:api"], "node scripts/docs/build-api-docs.mjs");
  assert.match(readFileSync("scripts/docs/site/index.html", "utf8"), /noindex/);
  assert.match(shared, /X-Robots-Tag/);
});

test("the reference holds no ticket or mobile number in the clear (the generator masks them: the repository is public)", { skip: !existsSync("developer-docs/data/index.json") }, () => {
  const idx = JSON.parse(readFileSync("developer-docs/data/index.json", "utf8"));
  const all = [readFileSync("developer-docs/data/index.json", "utf8"), ...idx.files.map((f: { h: string }) => readFileSync(`developer-docs/data/f/${f.h}.json`, "utf8"))].join("\n");
  assert.doesNotMatch(all, /(?<![\w.-])[34]\d{5}(?![\w.-])/);
  assert.doesNotMatch(all, /(?<![\w.-])[6-9]\d{9}(?![\w.-])/);
});

test("the built index has packages, files, routes, entities, SQL scripts and a search list, every route of the app and every file has its detail", { skip: !existsSync("developer-docs/data/index.json") }, () => {
  const idx = JSON.parse(readFileSync("developer-docs/data/index.json", "utf8"));
  for (const k of ["packages", "files", "routes", "pages", "entities", "sqls", "search"]) assert.ok(Array.isArray(idx[k]) && idx[k].length > 0, k);
  const urls = idx.routes.map((r: { url: string }) => r.url);
  assert.ok(urls.includes("/api/incidents") && urls.includes("/api/gate") && urls.includes("/api/downloads/chrome"), "the incidents, the sign-in door and the downloads are among the routes");
  assert.ok(idx.routes.every((r: { methods: unknown[] }) => r.methods.length > 0), "every route has its methods");
  assert.ok(idx.entities.some((e: { table: string }) => e.table === "ims.incidents"), "the incidents table is an entity");
  assert.ok(idx.files.every((f: { h: string }) => existsSync(`developer-docs/data/f/${f.h}.json`)), "every file of the index has its own detail file");
  assert.ok(["index.html", "app.js", "app.css"].every((f) => existsSync(`developer-docs/${f}`)), "the site files are there");
});
