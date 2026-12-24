// lib/lan-lights-answer.test.ts
// The four answers about the two LAN lights (lib/lan-lights-answer.ts): each is a different picture, they agree with the admin's knowledge, and the page goes the right way after each.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LAN_LIGHTS_ANSWERS, REFERENCE_LIGHTS, isLanLightsOutcome, lanLightsAnswer, lightsLinkUp, lightsNoLink } from "./lan-lights-answer";
import { LAN_LIGHTS_CASES } from "./lan-lights-knowledge";

const read = (...p: string[]) => readFileSync(new URL(`../${p.join("/")}`, import.meta.url), "utf8");

test("there are four answers, faults first, each with its own picture, words and log line", () => {
  assert.deepEqual(LAN_LIGHTS_ANSWERS.map((a) => a.value), ["off", "steady_only", "blink_only", "blinking_ok"]);
  assert.equal(new Set(LAN_LIGHTS_ANSWERS.map((a) => `${a.top}/${a.bottom}`)).size, 4);
  for (const a of LAN_LIGHTS_ANSWERS) assert.ok(a.short && a.title && a.text && a.pill && /^Rear LAN Port LEDs:/.test(a.log), a.value);
});

test("the pictures and colours are the admin knowledge's own, so the two windows cannot disagree", () => {
  const pairs = LAN_LIGHTS_ANSWERS.map((a) => `${a.top}/${a.bottom}/${a.tone}`).sort();
  assert.deepEqual(pairs, LAN_LIGHTS_CASES.map((c) => `${c.top}/${c.bottom}/${c.tone}`).sort());
  assert.deepEqual([lanLightsAnswer("steady_only")!.top, lanLightsAnswer("steady_only")!.bottom], ["off", "steady"]); // only the steady (link) light
  assert.deepEqual([lanLightsAnswer("blink_only")!.top, lanLightsAnswer("blink_only")!.bottom], ["blink", "off"]);
});

test("no steady light means no link (the power at the switch is asked); the steady light on means the wire is good (wait, restart again)", () => {
  assert.deepEqual((["off", "steady_only", "blink_only", "blinking_ok", ""] as const).map(lightsNoLink), [true, false, true, false, false]);
  assert.deepEqual((["off", "steady_only", "blink_only", "blinking_ok", ""] as const).map(lightsLinkUp), [false, true, false, true, false]);
});

test("a saved draft's two old values are still answers, and the picture starts from the healthy pair", () => {
  for (const v of ["", "off", "blinking_ok", "steady_only", "blink_only"]) assert.ok(isLanLightsOutcome(v), v);
  for (const v of ["dead", null, undefined, 1]) assert.ok(!isLanLightsOutcome(v));
  assert.equal(REFERENCE_LIGHTS.value, "blinking_ok");
  assert.equal(lanLightsAnswer(""), null);
});

test("the Raise page asks the four answers and the log says which one was seen", () => {
  const net = read("components", "raise", "connectivity", "NetworkTroubleshooter.tsx");
  assert.doesNotMatch(net, /lanLightsOutcome === "off"|lanLightsOutcome === "blinking_ok"/, "the page asks lightsNoLink / lightsLinkUp, never the two old words");
  assert.match(net, /steps\.push\(lanLightsAnswer\(lanLightsOutcome\)!\.log\)/);
  assert.equal((net.match(/lightsNoLink\(lanLightsOutcome\)/g) ?? []).length >= 5, true);
  assert.match(net, /Steady Link Light Only — Wait 10 Minutes/);
});
