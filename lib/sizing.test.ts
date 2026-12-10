// lib/sizing.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/sizing.test.ts   (it also runs with `npm test`)
// THE RULE OF ALL THREE APPS: every size is rem (or a share of the screen), so the whole interface scales together from the root font size (dsp-shared/src/sizeScale.css) and a laptop, a 24-inch monitor and anything bigger look the same, in proportion.
// The scan (what counts as a fixed px size) is dsp-shared/sizingGuard, tested there. Allowed here: 1px hairlines, media-query breakpoints, and the sign-in page's left panel (components/LoginInfoPanel.module.css),
// which is LOCKED as approved (lib/login.lock.test.ts) and which ESS's sign-in page was measured against.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filesUnder, pxOffenders } from "dsp-shared/sizingGuard";

test("no stylesheet, page or component uses a fixed px size (only 1px hairlines)", () => {
  const files = filesUnder(["app", "components"], /\.(css|tsx)$/).filter((f) => !f.endsWith("LoginInfoPanel.module.css"));
  assert.ok(files.length > 50 && files.some((f) => f.endsWith("globals.css")));
  const offenders = pxOffenders(files, { allow: [/--breakpoint/, /@media/] });
  assert.deepEqual(offenders, []);
});

test("the root size, the text scale and the page column come from dsp-shared, with no copy in the app", () => {
  const css = readFileSync("app/globals.css", "utf8");
  assert.match(css, /sizeScale\.css/);
  assert.match(css, /pageColumn\.css/);
  assert.doesNotMatch(css, /html\s*\{\s*font-size/);
});
