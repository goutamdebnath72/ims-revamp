// lib/connectivity-power.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/connectivity-power.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { modemLine, paxText, switchPowerCutAdvice, switchPowerCutResult, switchPowerLine } from "./connectivity-power";

test("the MRS numbers are written once, with the word PAX, or the place to find them when there are none", () => {
  assert.equal(paxText(["42222", "41694"]), "PAX 42222 / 41694");
  assert.ok(paxText([]).includes("PAX directory") && paxText(undefined).includes("PAX directory"));
  assert.equal(paxText(["", "41694"]), "PAX 41694");
});

test("the modem line says what happened, in the words of what was being looked at", () => {
  assert.equal(modemLine("none", "network"), "Modem: The PC's connection does not go through a modem.");
  assert.ok(modemLine("fixed", "services").endsWith("everything opens now."));
  assert.ok(modemLine("fixed", "network").endsWith("the network is back."));
  assert.ok(modemLine("not_fixed", "services").endsWith("something still does not open."));
  assert.ok(modemLine("not_fixed", "network").endsWith("the network is still down."));
});

test("the switch-power log line, advice and result name the area and MRS", () => {
  assert.ok(switchPowerLine("this PC's area", "cut").includes("LOAD SHEDDING"));
  assert.ok(switchPowerLine("the DVR's area", "on").includes("No load shedding"));
  assert.ok(switchPowerLine("this PC's area", "unknown").includes("could not find out"));
  assert.ok(switchPowerCutAdvice("this PC's area", ["41694"]).includes("PAX 41694") && switchPowerCutAdvice("the DVR's area", []).includes("the DVR's area"));
  const result = switchPowerCutResult("this PC's area", ["41694", "42222"]);
  assert.ok(result.startsWith("RESULT:") && result.includes("MRS (PAX 41694 / 42222)"));
});
