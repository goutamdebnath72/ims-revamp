// lib/quick-reset.test.ts: the short way for a password reset (lib/quick-reset.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { quickResetKindOf, quickResetOf, quickResetReply } from "./quick-reset";
import { firstReplyProblem } from "./field-report";
import { isFirstReplyEntry } from "./first-reply-race";

const base = { status: "New", typeName: "SAP PASSWORD/AUTHENTICATION" };

test("the two password types are known, any case; other types are not", () => {
  assert.equal(quickResetKindOf("SAP PASSWORD/AUTHENTICATION"), "sap");
  assert.equal(quickResetKindOf("SAP Password"), "sap");
  assert.equal(quickResetKindOf("ess password"), "ess");
  assert.equal(quickResetKindOf("EPMS PASSWORD"), null);
  assert.equal(quickResetKindOf("NETWORK"), null);
  assert.equal(quickResetKindOf(undefined), null);
});

test("the short way is open only on a New incident raised for the person themselves", () => {
  assert.equal(quickResetOf(base), "sap");
  assert.equal(quickResetOf({ ...base, typeName: "ESS PASSWORD" }), "ess");
  assert.equal(quickResetOf({ ...base, status: "Processed" }), null);
  assert.equal(quickResetOf({ ...base, affectedTicketNo: "441179" }), null);
  assert.equal(quickResetOf({ ...base, affectedUserId: "u1" }), null);
  assert.equal(quickResetOf({ ...base, affectedUser: { name: "X" } }), null);
  assert.equal(quickResetOf({ ...base, typeName: "NETWORK" }), null);
});

test("the reply a reset writes is a complete first reply that the race rule recognises", () => {
  for (const kind of ["sap", "ess"] as const) {
    const text = quickResetReply({ line: "Call received from ANUJ KUMAR BARUA, CUG 9434793187, at Thu 17 Dec 2026, 12:40 PM.", kind, name: "ANUJ KUMAR BARUA" });
    assert.equal(firstReplyProblem(text), null);
    assert.equal(isFirstReplyEntry({ action: "Action Taken", comment: text }), true);
    assert.match(text, new RegExp(`${kind.toUpperCase()} password reset`));
    assert.doesNotMatch(text, /Clarified by/);
  }
});
