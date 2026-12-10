// lib/login-throttle.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/login-throttle.test.ts   (it also runs with `npm test`)
// A guard over the SOURCE of the sign-in (lib/auth.ts): wrong passwords are counted with the one rule of dsp-shared (tested there, dsp-shared/src/loginThrottle.selftest.ts),
// a blocked ticket or address is refused BEFORE any password work, only a real "wrong password" is counted, and a correct one clears the pair.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("./auth.ts", import.meta.url), "utf8");
const authorize = src.slice(src.indexOf("async authorize("), src.indexOf("session: {"));

test("the sign-in uses the shared throttle", () => {
  assert.match(src, /from "dsp-shared\/loginThrottle"/);
  assert.match(src, /createLoginThrottle\(\)/);
});

test("a blocked ticket or address is refused before verifyEmployee (no password work)", () => {
  const blocked = authorize.indexOf("throttle.blocked(");
  const verify = authorize.indexOf("verifyEmployee(");
  assert.ok(blocked > 0 && verify > blocked, "the lock check must come before the password check");
});

test("only a wrong password is counted, and a success clears the pair", () => {
  assert.match(authorize, /reason === "wrong"\) throttle\.fail\(/);
  assert.match(authorize, /throttle\.succeed\(/);
});

test("raising incidents is limited per person (20 in 10 minutes) before anything is read or written", () => {
  const route = readFileSync(new URL("../app/api/incidents/route.ts", import.meta.url), "utf8");
  assert.match(route, /createLimiter\(\{ max: 20, windowMs: 10 \* 60_000 \}\)/);
  const post = route.slice(route.indexOf("export async function POST"));
  assert.ok(post.indexOf("raiseLimit.take(") > 0 && post.indexOf("raiseLimit.take(") < post.indexOf("request.json()"));
});
