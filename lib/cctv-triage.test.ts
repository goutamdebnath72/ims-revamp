// lib/cctv-triage.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/cctv-triage.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { cctvTriage, cctvVerdict, INITIAL_CCTV_ANSWERS, type CctvAnswers } from "./cctv-triage";
import { INITIAL_SERVICE_STATUS, tallyServices } from "./connectivity-services";

type In = Omit<Partial<CctvAnswers>, "services"> & { services?: Partial<CctvAnswers["services"]> };
const answers = (o: In = {}): CctvAnswers => ({
  ...INITIAL_CCTV_ANSWERS,
  scope: o.scope ?? "",
  link: o.link ?? "",
  services: { ...INITIAL_SERVICE_STATUS, ...(o.services ?? {}) },
  viewer: o.viewer ?? "",
  power: o.power ?? "",
});
const allOpen = { dsp_com: "open", sap: "open", ilink: "open", internet: "open" } as const;

test("nothing answered: not ready, no verdict", () => {
  const t = cctvTriage(answers());
  assert.equal(t.ready, false);
  assert.equal(t.verdict, "");
  assert.deepEqual(t.summaryLines, []);
});

test("only some cameras lost: Telecom at once, no other question, never a network verdict", () => {
  const t = cctvTriage(answers({ scope: "some" }));
  assert.equal(t.ready, true);
  assert.equal(t.verdict, "camera_or_cable");
  assert.equal(t.team, "Telecom");
  assert.ok(t.summaryLines.some((l) => l.startsWith("RESULT: NOT a network fault")));
  // the PC/TV answers do not change it
  assert.equal(cctvVerdict(answers({ scope: "some", link: "screen" })), "camera_or_cable");
});

test("all cameras lost but nothing more answered: still waiting", () => {
  assert.equal(cctvTriage(answers({ scope: "all" })).ready, false);
});

test("all cameras lost: the power at the DVR's place is asked first, nothing after it counts until it is answered", () => {
  assert.equal(cctvTriage(answers({ scope: "all", link: "pc", services: allOpen, viewer: "no_picture" })).ready, false);
  assert.equal(cctvTriage(answers({ scope: "all", link: "screen" })).ready, false);
});

test("load shedding at the DVR's place -> the MRS department, with its PAX numbers, whatever else was answered", () => {
  const t = cctvTriage(answers({ scope: "all", power: "cut" }), { mrsPax: ["41694", "42222"] });
  assert.equal(t.ready, true);
  assert.equal(t.verdict, "power_cut");
  assert.equal(t.team, "MRS department");
  assert.ok(t.advice.includes("PAX 41694 / 42222"));
  assert.ok(t.summaryLines.some((l) => l.includes("LOAD SHEDDING")));
  assert.ok(t.summaryLines[t.summaryLines.length - 1].includes("MRS (PAX 41694 / 42222)"));
  // answers given after a power cut (an old draft) do not change it
  assert.equal(cctvVerdict(answers({ scope: "all", power: "cut", link: "pc", services: { dsp_com: "not_open" } })), "power_cut");
});

test("load shedding with no PAX number read: still MRS, and the advice says where the number is", () => {
  const t = cctvTriage(answers({ scope: "all", power: "cut" }));
  assert.equal(t.verdict, "power_cut");
  assert.ok(t.advice.includes("PAX directory") && !/\d{5}/.test(t.advice));
});

test("only some cameras lost: the power is not asked and does not matter", () => {
  assert.equal(cctvVerdict(answers({ scope: "some", power: "cut" })), "camera_or_cable");
});

test("power on, or not found out: the rest of the check goes on, and the log says what was answered about the power", () => {
  const on = cctvTriage(answers({ scope: "all", power: "on", link: "screen" }));
  assert.equal(on.verdict, "direct_screen");
  assert.ok(on.summaryLines.some((l) => l.startsWith("2. Power At The DVR's Place: No load shedding")));
  const unknown = cctvTriage(answers({ scope: "all", power: "unknown", link: "screen" }));
  assert.equal(unknown.verdict, "direct_screen");
  assert.ok(unknown.summaryLines.some((l) => l.includes("could not find out")));
});

test("all cameras on a TV / monitor plugged into the DVR: the network is not involved -> Telecom, with the two things to check", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "screen" }));
  assert.equal(t.ready, true);
  assert.equal(t.verdict, "direct_screen");
  assert.equal(t.team, "Telecom");
  assert.ok(t.advice.includes("input") && t.advice.includes("power light"));
  assert.ok(t.summaryLines.some((l) => l.includes("the network is not involved")));
  assert.ok(t.summaryLines[t.summaryLines.length - 1].startsWith("RESULT: NOT a network fault"));
});

test("all cameras on a PC: the answers about the PC are needed", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc" }));
  assert.equal(t.ready, false);
  assert.equal(cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: { dsp_com: "open" } })).ready, false);
});

test("PC: everything opens -> the viewer question is still to answer", () => {
  assert.equal(cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: allOpen })).ready, false);
});

test("PC: everything opens and the viewer cannot connect to the DVR -> the DVR's own link is the suspect -> the network team", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_connect" }));
  assert.equal(t.ready, true);
  assert.equal(t.verdict, "dvr_unreachable");
  assert.equal(t.team, "C&IT network team");
  assert.ok(t.summaryLines.some((l) => l.includes("cannot connect to the DVR")));
});

test("PC: everything opens and the viewer connects but the pictures are black -> not a network fault -> Telecom", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_picture" }));
  assert.equal(t.verdict, "not_network");
  assert.equal(t.team, "Telecom");
  assert.ok(t.summaryLines.some((l) => l.includes("Opens: www.dsp.com (Intranet), SAP, iLink, Internet (Google / sail.in)")));
});

test("PC: software that is not installed does not count against the PC", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", viewer: "no_picture", services: { dsp_com: "open", sap: "not_applicable", ilink: "not_applicable", internet: "not_applicable" } }));
  assert.equal(t.verdict, "not_network");
  assert.ok(t.summaryLines.some((l) => l.includes("Not Installed / Proxy N/A: SAP, iLink, Internet")));
});

test("PC: any service that does not open -> network suspected -> the network team, even before the rest is answered", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: { dsp_com: "not_open" } }));
  assert.equal(t.ready, true);
  assert.equal(t.verdict, "network");
  assert.equal(t.team, "C&IT network team");
  assert.ok(t.summaryLines.some((l) => l.includes("Does Not Open: www.dsp.com (Intranet)")));
  assert.equal(cctvVerdict(answers({ scope: "all", power: "on", link: "pc", services: { sap: "not_open", dsp_com: "open", ilink: "open", internet: "open" } })), "network");
});

test("PC: a service that does not open decides 'network' whatever the viewer answer was before", () => {
  assert.equal(cctvVerdict(answers({ scope: "all", power: "on", link: "pc", viewer: "no_picture", services: { dsp_com: "not_open" } })), "network");
});

test("every ready result has a header, a result line and a team; a result that is not ready has none", () => {
  const ready = [answers({ scope: "some" }), answers({ scope: "all", power: "cut" }), answers({ scope: "all", power: "on", link: "screen" }), answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_connect" }), answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_picture" }), answers({ scope: "all", power: "on", link: "pc", services: { sap: "not_open" } })];
  for (const a of ready) {
    const t = cctvTriage(a);
    assert.ok(t.ready && t.team && t.headline && t.advice);
    assert.ok(t.summaryLines[0].startsWith("==="));
    assert.ok(t.summaryLines[t.summaryLines.length - 1].startsWith("RESULT:"));
  }
  assert.equal(cctvTriage(answers()).team, "");
});

test("the service tally counts what was answered", () => {
  const t = tallyServices({ dsp_com: "open", sap: "not_open", ilink: "", internet: "not_applicable" });
  assert.deepEqual([t.open, t.failing, t.notApplicable, t.allAnswered, t.hasUnansweredOptional], [["dsp_com"], ["sap"], ["internet"], false, true]);
});

import { isCctvIncidentType } from "@/components/raise/constants";
test("the CCTV type is recognised by its name, whatever the capitals; the other types are not", () => {
  assert.equal(isCctvIncidentType("CCTV"), true);
  assert.equal(isCctvIncidentType("cctv camera"), true);
  assert.deepEqual(["NETWORK", "INTERNET", "BIOMETRIC", "", null, undefined].map(isCctvIncidentType), [false, false, false, false, false, false]);
});
