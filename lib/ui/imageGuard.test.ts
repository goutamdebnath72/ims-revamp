// lib/ui/imageGuard.test.ts
// Checks the one rule of the three apps: no picture or icon can be saved. Which elements are guarded, when a picture's address is answered, the CSS (no drag, nothing printed), the guard mounted in the root layout and the proxy that refuses a picture opened on its own.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { imageFetchAllowed, isGuardedElement } from "./imageGuard";
import { config, proxy } from "../../proxy";

const h = (o: Record<string, string>) => new Headers(o);
const el = (tagName: string, inFrame = false) => ({ tagName, closest: (s: string) => (inFrame && /data-photo/.test(s) ? {} : null) });

test("a picture's or icon's elements are guarded (img, canvas, picture, video, svg, any case); a plain paragraph or button is not", () => {
  for (const t of ["IMG", "img", "CANVAS", "PICTURE", "VIDEO", "SVG", "svg"]) assert.ok(isGuardedElement(el(t)), t);
  assert.ok(isGuardedElement(el("SPAN", true)));
  assert.ok(!isGuardedElement(el("P")) && !isGuardedElement(el("BUTTON")) && !isGuardedElement(null) && !isGuardedElement({}));
});

test("a picture loaded into a page is answered; one opened on its own (document, empty, iframe) is not; a request that says nothing is not refused here", () => {
  assert.ok(imageFetchAllowed(h({ "sec-fetch-dest": "image" })));
  for (const d of ["document", "empty", "iframe"]) assert.ok(!imageFetchAllowed(h({ "sec-fetch-dest": d })), d);
  assert.ok(imageFetchAllowed(h({})));
});

test("globals.css: nothing can be dragged, selected or long-pressed, and Print / Save as PDF leaves every picture and icon out", () => {
  const css = readFileSync("app/globals.css", "utf8");
  assert.match(css, /-webkit-user-drag:\s*none/);
  assert.match(css, /-webkit-touch-callout:\s*none/);
  assert.match(css, /@media print\s*\{\s*img,\s*picture,\s*canvas,\s*video,\s*svg\s*\{\s*display:\s*none\s*!important/);
});

test("the root layout mounts the guard, and the guard refuses the right-click menu and the drag on the whole document and cleans up after itself", () => {
  const layout = readFileSync("app/layout.tsx", "utf8");
  assert.match(layout, /import ImageGuard from "@\/components\/ImageGuard"/);
  assert.match(layout, /<ImageGuard \/>/);
  const guard = readFileSync("components/ImageGuard.tsx", "utf8");
  for (const ev of ["contextmenu", "dragstart"]) {
    assert.ok(guard.includes(`addEventListener("${ev}", refuse, true)`), ev);
    assert.ok(guard.includes(`removeEventListener("${ev}"`), ev);
  }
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
