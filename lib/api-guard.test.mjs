// lib/api-guard.test.mjs
// Run: node --test lib/api-guard.test.mjs
// A guard over the SOURCE of every API route (app/api/**/route.ts or route.js): each one must either ask who is signed in, or be on the short list below of routes that are open on purpose, each with its reason. A new route that forgets the check fails here.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..", "app", "api");

// Open on purpose: the sign-in machinery itself, the one-time-code door, the development-only console bridge (404 in production) and the error reports of the browser.
const OPEN = {
  "auth/[...nextauth]/route.ts": "the sign-in itself",
  "gate/route.ts": "the intranet button's one-time code is its own proof (lib/gate)",
  "dev/console/route.ts": "development only, answers 404 in production",
  "client-errors/route.ts": "the browser's error reports, open on purpose (an error on the sign-in page matters too): production only, same origin, 8 KB, rate limited, always an empty 204 (dsp-shared/errorLogRoute)",
};

function routes(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? routes(p) : name === "route.ts" || name === "route.js" ? [p] : [];
  });
}

test("every API route asks who is signed in (or is on the list of routes that are open on purpose)", () => {
  const missing = [];
  for (const file of routes(ROOT)) {
    const rel = relative(ROOT, file);
    if (OPEN[rel]) continue;
    const src = readFileSync(file, "utf8");
    if (!/getServerSession\(/.test(src)) missing.push(rel);
  }
  assert.deepEqual(missing, [], "routes without a session check: " + missing.join(", "));
});

test("the routes that read or change one incident do not stop at 'somebody is signed in': they use the rules of lib/incident-access.ts", () => {
  const src = readFileSync(join(ROOT, "incidents", "[id]", "route.ts"), "utf8");
  assert.match(src, /canViewIncident/);
  assert.match(src, /canUpdateIncident/);
  assert.match(src, /canEditAuditEntry/);
});

test("a signed-out call of the incident list is a 401, not a crash on session.user", () => {
  const src = readFileSync(join(ROOT, "incidents", "route.ts"), "utf8");
  const get = src.slice(src.indexOf("export async function GET"), src.indexOf("export async function POST"));
  assert.match(get, /401/);
});
