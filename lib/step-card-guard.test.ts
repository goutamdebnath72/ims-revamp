// Every step of every self-check is written with the one shared <StepCard> (components/raise/shared/StepCard.tsx), so every incident type with a troubleshooting process shows the active step the same way (my rule, 2026-12-20).
// This reads the screen files and fails when a step is written by hand again: a number typed into a heading ("3. Restart …") or a hand-made coloured "Step B" / "SAP Check 2" pill.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(process.cwd(), "components", "raise");

function screenFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "guide" ? [] : screenFiles(path);
    return name.endsWith(".tsx") && name !== "StepCard.tsx" ? [path] : [];
  });
}

const files = screenFiles(ROOT);

test("the check screens were found", () => {
  assert.ok(files.length > 20);
});

test("no heading carries a hand-typed step number", () => {
  const typed = /<(p|h3)\s[^>]*className="[^"]*font-(bold|semibold)[^"]*"[^>]*>\s*(\{number\}|\{[^{}]*\?[^{}]*\}|\d+)\.\s/;
  const bad = files.filter((f) => typed.test(readFileSync(f, "utf8")));
  assert.deepEqual(bad, [], "write <StepCard number={n} title={…}> instead of a typed 'n.'");
});

test("no hand-made coloured step pill", () => {
  const pill = /rounded-full bg-gradient-to-r[^"]*uppercase tracking-wider text-white[^>]*>\s*(Step [A-Z0-9]|(SAP|OTP) Check|iLink Check)/;
  const bad = files.filter((f) => pill.test(readFileSync(f, "utf8")));
  assert.deepEqual(bad, [], "write <StepCard number=\"B\" title={…}> instead of a hand-made pill");
});

test("the parts below the check enter the page's flow, so the glow leaves a finished check (my rule, 2026-12-21)", () => {
  const form = readFileSync(join(ROOT, "RaiseIncidentForm.tsx"), "utf8");
  assert.match(form, /<StepCard number=\{<MapPin[^>]*\/>\} title="Department and Location" group="form" done=\{isPlaceFilled\} enabled=\{isCard1TopValid\}>/);
  assert.match(form, /flow=\{\{ group: "form", done: isCard2Valid, enabled: isCard1TopValid \}\}/);
  assert.match(form, /flow=\{\{ group: "form", done: isCard3Valid, enabled: isCard1TopValid \}\}/);
});
