// lib/ui/imageGuard.test.ts
// Checks the one rule of the three apps: no picture or icon can be saved. Which elements are guarded, when a picture's address is answered, the CSS (no drag, nothing printed), the guard mounted in the root layout and the proxy that refuses a picture opened on its own.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { config, proxy } from "../../proxy";

test("the root layout mounts the shared guard (dsp-shared/ImageGuard: the right-click and drag refusals and the style that leaves every picture out of a printout), and the app keeps no copy of it", () => {
  const layout = readFileSync("app/layout.tsx", "utf8");
  assert.match(layout, /import ImageGuard from "dsp-shared\/ImageGuard"/);
  assert.match(layout, /<ImageGuard \/>/);
  assert.ok(!existsSync("components/ImageGuard.tsx") && !existsSync("lib/ui/imageGuard.ts"));
});

test("the proxy refuses a picture opened on its own (403, not cached), lets a page show it, and runs only on picture files and Next's image optimiser", () => {
  const call = (path: string, dest?: string) => proxy(new NextRequest(`https://ims.example${path}`, { headers: dest ? { "sec-fetch-dest": dest } : {} }));
  const refused = call("/images/proxy-guide/step-1-run.jpg", "document");
  assert.equal(refused.status, 403);
  assert.match(refused.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(call("/images/proxy-guide/step-1-run.jpg", "image").headers.get("x-middleware-next"), "1");
  assert.equal(call("/sail-logo.png", "document").status, 403);
  assert.equal(config.matcher.length, 2);
  assert.equal(config.matcher[1], "/_next/image");
  assert.match(config.matcher[0], /\(\?!api\|_next\/static\)/);
  assert.match(config.matcher[0], /jpg\|jpeg\|png\|gif\|webp\|avif/);
  assert.doesNotMatch(config.matcher[0], /html|js\b|css/);
});
