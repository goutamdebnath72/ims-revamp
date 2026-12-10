// lib/security-headers.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/security-headers.test.ts   (it also runs with `npm test`)
// IMS answers EVERY page, picture and API call with the six security headers of dsp-shared/securityHeaders (tested there), and does not announce its framework. IMS makes no outside request, so its Content-Security-Policy names no outside address.
import test from "node:test";
import assert from "node:assert/strict";
import loaded from "../next.config.mjs";

const config = loaded as { poweredByHeader: boolean; headers: () => Promise<{ source: string; headers: { key: string; value: string }[] }[]> };

test("every path gets the six security headers", async () => {
  const rules = await config.headers();
  assert.equal(rules.length, 1);
  assert.equal(rules[0].source, "/:path*");
  const keys = rules[0].headers.map((h: { key: string }) => h.key);
  for (const k of ["Strict-Transport-Security", "X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy", "Content-Security-Policy"]) assert.ok(keys.includes(k), k);
});

test("nobody may frame IMS and the policy names no outside address", async () => {
  const h = (await config.headers())[0].headers as { key: string; value: string }[];
  assert.equal(h.find((x) => x.key === "X-Frame-Options")?.value, "DENY");
  const csp = h.find((x) => x.key === "Content-Security-Policy")!.value;
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /https?:|\*/);
});

test("the framework is not announced", () => {
  assert.equal(config.poweredByHeader, false);
});
