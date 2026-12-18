// lib/lan-lights-knowledge.test.ts: I check that the LAN-light knowledge is complete and that only admin and sup-admin get the button.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LAN_LIGHTS_CASES, LAN_LIGHTS_RULES } from "./lan-lights-knowledge";

test("the four light cases are all there, each with a different picture", () => {
  assert.deepEqual(LAN_LIGHTS_CASES.map((c) => c.id), ["both-off", "link-only", "both-on", "blink-only"]);
  const pictures = new Set(LAN_LIGHTS_CASES.map((c) => `${c.top}/${c.bottom}`));
  assert.equal(pictures.size, 4);
  for (const c of LAN_LIGHTS_CASES) {
    assert.ok(c.seen && c.meaning && c.next && c.causes.length > 0, c.id);
  }
});

test("both lights off is a physical fault; one steady light is not the cable", () => {
  const off = LAN_LIGHTS_CASES.find((c) => c.id === "both-off")!;
  const link = LAN_LIGHTS_CASES.find((c) => c.id === "link-only")!;
  assert.match(off.meaning, /physical/i);
  assert.match(link.next, /Do not blame the cable/);
  assert.equal(LAN_LIGHTS_RULES.length, 2);
});

test("the button is for admin and sup-admin only: the picture shows it only when told isAdmin, and the check passes the role", () => {
  const visual = readFileSync(new URL("../components/raise/connectivity/LanPortVisual.tsx", import.meta.url), "utf8");
  assert.match(visual, /\{isAdmin && \(/);
  const net = readFileSync(new URL("../components/raise/connectivity/NetworkTroubleshooter.tsx", import.meta.url), "utf8");
  assert.match(net, /<LanPortVisual[^>]*isAdmin=\{isAdmin\}/);
  const form = readFileSync(new URL("../components/raise/RaiseIncidentForm.tsx", import.meta.url), "utf8");
  assert.match(form, /isAdmin = role === "admin" \|\| role === "sys_admin"|isAdmin=\{isAdmin\}/);
});

test("the picture's two buttons and the two answer boxes are one answer: both pairs call the same chooser and the picture follows the answer", () => {
  const visual = readFileSync(new URL("../components/raise/connectivity/LanPortVisual.tsx", import.meta.url), "utf8");
  assert.match(visual, /onOutcome\("blinking_ok"\)/);
  assert.match(visual, /onOutcome\("off"\)/);
  assert.match(visual, /const isHealthy = outcome !== "off"/);
  assert.doesNotMatch(visual, /setPreviewMode/, "no private picture state any more");
  const net = readFileSync(new URL("../components/raise/connectivity/NetworkTroubleshooter.tsx", import.meta.url), "utf8");
  assert.match(net, /onOutcome=\{chooseLanLights\}/);
  assert.match(net, /outcome=\{lanLightsOutcome\}/);
  assert.match(net, /onClick=\{\(\) => chooseLanLights\("off"\)\}/);
  assert.match(net, /onClick=\{\(\) => chooseLanLights\("blinking_ok"\)\}/);
});
