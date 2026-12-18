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
  // a PC view normally comes with "the PC starts"; the tests of the start question itself give it explicitly
  pcStart: o.pcStart ?? (o.link === "pc" ? "ok" : ""),
  services: { ...INITIAL_SERVICE_STATUS, ...(o.services ?? {}) },
  viewer: o.viewer ?? "",
  power: o.power ?? "",
  modem: o.modem ?? "",
  switchPower: o.switchPower ?? "",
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

test("PC: everything opens and the viewer cannot connect to the DVR -> the switch's power is asked, then the DVR's own link is the suspect -> the network team", () => {
  assert.equal(cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_connect" })).ready, false);
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_connect", switchPower: "on" }));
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
  assert.ok(t.summaryLines.some((l) => l.includes("Not Installed: SAP, iLink | Proxy Not Set: Internet (Google / sail.in)")));
});

const failing = { dsp_com: "not_open" } as const;

test("PC: something does not open -> the modem is asked next, nothing is decided before it is answered", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: failing }));
  assert.equal(t.ready, false);
  assert.equal(t.verdict, "");
});

test("PC: no modem, switch's place has power (or not found out) -> network suspected -> the network team", () => {
  for (const sp of ["on", "unknown"] as const) {
    const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: failing, modem: "none", switchPower: sp }));
    assert.equal(t.ready, true);
    assert.equal(t.verdict, "network");
    assert.equal(t.team, "C&IT network team");
    assert.ok(t.summaryLines.some((l) => l.includes("Does Not Open: www.dsp.com (Intranet)")));
    assert.ok(t.summaryLines.some((l) => l.includes("does not go through a modem")));
  }
  assert.equal(cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: failing, modem: "none" })).ready, false);
  assert.equal(cctvVerdict(answers({ scope: "all", power: "on", link: "pc", services: { sap: "not_open", dsp_com: "open", ilink: "open", internet: "open" }, modem: "none", switchPower: "on" })), "network");
});

test("PC: the modem was restarted and something still does not open -> the network team, and the log says the restart did not help", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: failing, modem: "not_fixed", switchPower: "on" }));
  assert.equal(t.verdict, "network");
  assert.ok(t.advice.includes("Restarting the modem did not help"));
  assert.ok(t.summaryLines.some((l) => l.includes("restarted and something still does not open")));
  assert.ok(t.summaryLines[t.summaryLines.length - 1].includes("modem was restarted without effect"));
});

test("PC: the modem was restarted and everything opens now -> the PC's network is fine -> the viewer question follows", () => {
  const base = { scope: "all", power: "on", link: "pc", services: failing, modem: "fixed" } as const;
  assert.equal(cctvTriage(answers(base)).ready, false);
  const black = cctvTriage(answers({ ...base, viewer: "no_picture" }));
  assert.equal(black.verdict, "not_network");
  assert.ok(black.summaryLines.some((l) => l.includes("it was restarted and everything opens now")));
  assert.equal(cctvVerdict(answers({ ...base, viewer: "no_connect", switchPower: "on" })), "dvr_unreachable");
});

test("PC: no power at the network switch's place -> the MRS department with its PAX numbers, in both network cases", () => {
  const net = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: failing, modem: "none", switchPower: "cut" }), { mrsPax: ["41694", "42222"] });
  assert.equal(net.verdict, "switch_power_cut");
  assert.equal(net.team, "MRS department");
  assert.ok(net.advice.includes("PAX 41694 / 42222") && net.advice.includes("this PC's area"));
  assert.ok(net.summaryLines.some((l) => l.includes("LOAD SHEDDING")));
  const dvr = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_connect", switchPower: "cut" }), { mrsPax: ["41694"] });
  assert.equal(dvr.verdict, "switch_power_cut");
  assert.ok(dvr.advice.includes("the DVR's area") && dvr.advice.includes("PAX 41694"));
  // without the numbers it still names MRS and says where to look
  assert.ok(cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: failing, modem: "none", switchPower: "cut" })).advice.includes("PAX directory"));
});

test("the log numbers the steps in the order they are shown, however many were asked", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", services: failing, modem: "none", switchPower: "on" }));
  const numbered = t.summaryLines.filter((l) => /^\d+\. /.test(l));
  assert.deepEqual(numbered.map((l) => l.split(".")[0]), ["1", "2", "3", "4", "5", "6", "7"]);
  assert.ok(numbered[3].startsWith("4. PC Start"));
  assert.ok(numbered[1].startsWith("2. Power At The DVR's Place"));
});

test("PC: a service that does not open decides 'network' whatever the viewer answer was before", () => {
  assert.equal(cctvVerdict(answers({ scope: "all", power: "on", link: "pc", viewer: "no_picture", services: failing, modem: "none", switchPower: "on" })), "network");
});

test("every ready result has a header, a result line and a team; a result that is not ready has none", () => {
  const ready = [answers({ scope: "some" }), answers({ scope: "all", power: "cut" }), answers({ scope: "all", power: "on", link: "screen" }), answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_connect", switchPower: "on" }), answers({ scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_picture" }), answers({ scope: "all", power: "on", link: "pc", services: { sap: "not_open" }, modem: "none", switchPower: "on" }), answers({ scope: "all", power: "on", link: "pc", services: failing, modem: "none", switchPower: "cut" })];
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

test("PC branch: the PC's start is asked first; nothing after it counts until it is answered", () => {
  const base = { scope: "all", power: "on", link: "pc", services: allOpen, viewer: "no_picture" } as const;
  assert.equal(cctvTriage(answers({ ...base, pcStart: "" })).ready, false);
  assert.equal(cctvTriage(answers({ ...base, pcStart: "ok" })).ready, true);
});

test("the PC does not start -> ETL (hardware / Windows), not the network team and not Telecom; the log says what to do", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", pcStart: "broken" }));
  assert.equal(t.ready, true);
  assert.equal(t.verdict, "pc_not_starting");
  assert.equal(t.team, "ETL");
  assert.ok(t.summaryLines.some((l) => l.includes("PC Start") && l.includes("does not start properly")));
  const last = t.summaryLines[t.summaryLines.length - 1];
  assert.ok(last.startsWith("RESULT: NOT a network fault") && last.includes("refer to ETL") && last.includes("PC & PERIPHERALS"));
  // answers given after it (an old draft, or a changed mind) do not change it
  assert.equal(cctvVerdict(answers({ scope: "all", power: "on", link: "pc", pcStart: "broken", services: { dsp_com: "not_open" }, modem: "none", switchPower: "cut" })), "pc_not_starting");
});

test("the PC does not start but only some cameras are lost, or the DVR has no power, or it is a TV: those verdicts stay (the PC is not asked)", () => {
  assert.equal(cctvVerdict(answers({ scope: "some", pcStart: "broken" })), "camera_or_cable");
  assert.equal(cctvVerdict(answers({ scope: "all", power: "cut", pcStart: "broken" })), "power_cut");
  assert.equal(cctvVerdict(answers({ scope: "all", power: "on", link: "screen", pcStart: "broken" })), "direct_screen");
});

test("the PC starts: the log records it and the numbering carries on", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", pcStart: "ok", services: allOpen, viewer: "no_picture" }));
  assert.ok(t.summaryLines.some((l) => l.includes("Windows starts properly and the desktop appears")));
});

test("the PC does not start: the advice is short and names ETL's PAX numbers", () => {
  const t = cctvTriage(answers({ scope: "all", power: "on", link: "pc", pcStart: "broken" }), { etlPax: ["43001", "43002"] });
  assert.ok(t.advice.includes("beyond the scope of C&IT") && t.advice.endsWith("ETL department."));
  assert.ok(t.summaryLines[t.summaryLines.length - 1].includes("ETL (PAX 43001 / 43002)"));
  assert.ok(cctvTriage(answers({ scope: "all", power: "on", link: "pc", pcStart: "broken" })).advice.includes("PAX directory"));
});
