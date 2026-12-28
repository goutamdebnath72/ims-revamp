// The shared upload pill's typeface (Inter 600, from the upload animation video I was given, my request 2026-12-28) is served from this app's own public/fonts/inter/, because the content security policy lets fonts come only from the app itself.
// The master files live once in dsp-shared; these copies must be byte for byte the same, so a font is changed in dsp-shared and copied, never edited here.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const FILES = ["inter-latin-600-normal.woff2", "OFL.txt"];

test("the upload pill's font files here are byte for byte the shared master files", () => {
  for (const f of FILES) {
    const master = readFileSync(join(root, "node_modules/dsp-shared/src/fonts/inter", f));
    const copy = readFileSync(join(root, "public/fonts/inter", f));
    assert.ok(master.length > 1000, `${f} master is present`);
    assert.ok(master.equals(copy), `${f} here equals the shared one`);
  }
});
