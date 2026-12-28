// lib/self-check-way-out.test.ts: I check the one way out of a self-check (lib/self-check-way-out.ts, components/raise/shared/SelfCheckWayOut.tsx): what it writes, that the journey reader still sees it as "direct", that an admin never keeps it, and that the three checks really use the module.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { INITIAL_WAY_OUT, WAY_OUT_LOG, readWayOut, wayOutState, type WayOutKind } from "./self-check-way-out";
import { parseDescription } from "./raise-journey";
import { CCTV_HEAD } from "./cctv-triage";

const KINDS: WayOutKind[] = ["network", "biometric", "cctv"];

test("nothing is written and the form is not ready until the box is ticked", () => {
  for (const k of KINDS) {
    const s = wayOutState(k, { skipConfirmed: false, skipNote: "please come" });
    assert.equal(s.isReadyToProceed, false);
    assert.deepEqual(s.summaryLines, []);
  }
});

test("ticked: the check's header, the selection line, and the note only when there is one (trimmed)", () => {
  for (const k of KINDS) {
    const plain = wayOutState(k, { skipConfirmed: true, skipNote: "   " });
    assert.equal(plain.isReadyToProceed, true);
    assert.deepEqual(plain.summaryLines, [WAY_OUT_LOG[k].head, WAY_OUT_LOG[k].selection]);
    const noted = wayOutState(k, { skipConfirmed: true, skipNote: "  away from my seat " });
    assert.equal(noted.summaryLines[2], "Requestor Note: away from my seat");
  }
  assert.equal(WAY_OUT_LOG.cctv.head, CCTV_HEAD, "the CCTV way out writes the CCTV log's own header");
});

test("the journey reader takes each way out as 'direct', of the right kind, with no steps; a word in the note does not count", () => {
  const kinds = { network: "connectivity", biometric: "biometric", cctv: "cctv" } as const;
  for (const k of KINDS) {
    const text = ["Cameras are off", "", ...wayOutState(k, { skipConfirmed: true, skipNote: "I am away" }).summaryLines].join("\n");
    const c = parseDescription(text).checks[0];
    assert.equal(c.kind, kinds[k]);
    assert.equal(c.direct, true, k);
    assert.equal(c.steps.length, 0);
  }
  const lookalike = parseDescription(["x", "", CCTV_HEAD, "1. Cameras Affected: ALL the cameras of this DVR show no view.", "Requestor Note: declined Request Visit Directly"].join("\n")).checks[0];
  assert.equal(lookalike.direct, false);
});

test("a saved draft: the way out is kept for a standard user, never for an admin or sup-admin; an old draft has none", () => {
  const saved = { mode: "skip_visit" as const, skipConfirmed: true, skipNote: "away" };
  assert.deepEqual(readWayOut(saved, false), saved);
  assert.equal(readWayOut(saved, true).mode, "guided");
  assert.deepEqual(readWayOut(undefined, false), INITIAL_WAY_OUT);
  assert.deepEqual(readWayOut({}, false), INITIAL_WAY_OUT);
});

test("Network, Biometric and CCTV all take the way out from the one module, and none of them keeps a copy of it", () => {
  for (const f of ["connectivity/NetworkTroubleshooter.tsx", "biometric/BiometricTroubleshooter.tsx", "cctv/CctvTroubleshooter.tsx"]) {
    const src = readFileSync(new URL(`../components/raise/${f}`, import.meta.url), "utf8");
    assert.match(src, /useWayOut\("(network|biometric|cctv)", isAdmin\)/, f);
    assert.match(src, /<WayOutSwitch wayOut=\{wayOut\} \/>/, f);
    assert.match(src, /<WayOutPanel wayOut=\{wayOut\}/, f);
    assert.doesNotMatch(src, /Requestor Note|Selection: Request|accent-amber-600/, `${f} must not write the way out itself`);
  }
  const form = readFileSync(new URL("../components/raise/RaiseIncidentForm.tsx", import.meta.url), "utf8");
  assert.match(form, /<CctvTroubleshooter[^>]*isAdmin=\{isAdmin\}/s, "the form tells the CCTV check the role");
});
