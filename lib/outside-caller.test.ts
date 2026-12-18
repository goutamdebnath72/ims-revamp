// lib/outside-caller.test.ts
// A caller who is not a DSP employee (lib/outside-caller.ts): I check what I accept, the one line I keep, and that the server builds it itself.
import test from "node:test";
import assert from "node:assert/strict";
import { callerLabel, callerProblem, cleanCallerPart, CALLER_NAME_MAX, CALLER_ORG_MAX } from "./outside-caller";
import { pickSubjectRef, whoIsItAbout } from "./raise-subject";
import { onBehalfView } from "./on-behalf";
import { incidentDepartment } from "./incident-department";
import { submissionKey } from "./duplicate-incident";

const ME = { ticketNo: "400001", name: "Admin", code: 98540, contactNo: "9434791234" };

test("a name and an organisation are both needed", () => {
  assert.equal(callerProblem("Milan Mandal", "CISF"), null);
  assert.match(String(callerProblem("", "CISF")), /name/i);
  assert.match(String(callerProblem("M", "CISF")), /name/i);
  assert.match(String(callerProblem("12345", "CISF")), /letters/i);
  assert.match(String(callerProblem("Milan", "")), /from/i);
  assert.match(String(callerProblem("Milan", "C")), /from/i);
  assert.ok(callerProblem("A".repeat(CALLER_NAME_MAX + 1), "CISF"));
  assert.ok(callerProblem("Milan", "X".repeat(CALLER_ORG_MAX + 1)));
});

test("the kept line is NAME (ORGANISATION) in capitals with single spaces, and empty when the parts are not good", () => {
  assert.equal(cleanCallerPart("  milan   mandal "), "MILAN MANDAL");
  assert.equal(callerLabel(" milan  mandal ", "cisf"), "MILAN MANDAL (CISF)");
  assert.equal(callerLabel("", "CISF"), "");
});

test("the form: a typed caller makes a known subject with no ticket, no record and nothing of the admin; an unfinished one is not known yet", () => {
  const base = { essPasswordType: false, essAffected: undefined, otherMode: true, otherFound: undefined, me: ME };
  assert.deepEqual(whoIsItAbout({ ...base, outsideCaller: { name: "Milan Mandal", org: "" } }), { known: false, other: true });
  const s = whoIsItAbout({ ...base, outsideCaller: { name: "Milan Mandal", org: "cisf" } });
  assert.deepEqual(s, { known: true, other: true, ticketNo: "", name: "MILAN MANDAL (CISF)", department: { code: null }, contactNo: null, caller: true });
  assert.ok(!JSON.stringify(s).includes("400001") && !JSON.stringify(s).includes("98540"));
  // "Another User" off: I ignore the caller boxes
  assert.equal(whoIsItAbout({ ...base, otherMode: false, outsideCaller: { name: "Milan Mandal", org: "CISF" } }).known && (whoIsItAbout({ ...base, otherMode: false, outsideCaller: { name: "Milan Mandal", org: "CISF" } }) as { other: boolean }).other, false);
});

test("the server: only an admin can raise for a caller, a chosen DSP user comes first, and the line is built there", () => {
  const body = { incidentType: "Network", callerName: "milan mandal", callerOrg: "cisf" };
  assert.deepEqual(pickSubjectRef({ role: "admin" }, body), { kind: "caller", label: "MILAN MANDAL (CISF)" });
  assert.deepEqual(pickSubjectRef({ role: "sys_admin" }, body), { kind: "caller", label: "MILAN MANDAL (CISF)" });
  assert.deepEqual(pickSubjectRef({ role: "standard" }, body), { kind: "self" }, "a standard user cannot raise for a caller");
  assert.deepEqual(pickSubjectRef({ role: "admin" }, { ...body, affectedUserId: "u1" }), { kind: "id", id: "u1" });
  assert.deepEqual(pickSubjectRef({ role: "admin" }, { incidentType: "Network", callerName: "Milan", callerOrg: "" }), { kind: "self" }, "half a caller is nobody");
});

test("the incident page and lists: the admin who raised it sees the caller; others see who took the call; no department is invented", () => {
  const incident = { requestor: { ticketNo: "400001", name: "Admin", department: { name: "C&IT" } }, jobFrom: "MILAN MANDAL (CISF)" };
  assert.deepEqual(onBehalfView({ ticketNo: "400001" }, incident), { kind: "caller-by-you", caller: "MILAN MANDAL (CISF)" });
  assert.deepEqual(onBehalfView({ ticketNo: "123456" }, incident), { kind: "caller", caller: "MILAN MANDAL (CISF)", by: { name: "Admin", ticketNo: "400001", department: "C&IT" } });
  assert.equal(onBehalfView({ ticketNo: "400001" }, { requestor: incident.requestor }), null, "an ordinary incident says nothing");
  assert.equal(incidentDepartment(incident), "", "never the department of the admin who took the call");
});

test("two different callers with the same words are two incidents", () => {
  const a = submissionKey({ incidentType: "Network", description: "Network down", jobFrom: "A ONE (CISF)" });
  const b = submissionKey({ incidentType: "Network", description: "Network down", jobFrom: "B TWO (CISF)" });
  assert.notEqual(a, b);
});

import { waitingForCaller, callerSilent } from "./solution-wait";
import { isOutsideCall } from "./on-behalf";

test("nobody waits three days for a caller who cannot answer: the admin may resolve after the solution", () => {
  const trail = [{ action: "Password Reset", author: "A", timestamp: new Date().toISOString(), comment: "ID : D1 ; New Password : x" }];
  const dsp = { status: "Processed", auditTrail: trail, requestor: { ticketNo: "400001" }, affectedTicketNo: "222222" };
  const outside = { status: "Processed", auditTrail: trail, requestor: { ticketNo: "400001" }, jobFrom: "MILAN MANDAL (CISF)" };
  assert.equal(isOutsideCall(outside), true);
  assert.equal(isOutsideCall(dsp), false);
  assert.equal(isOutsideCall({ requestor: { ticketNo: "400001" } }), false);
  assert.equal(waitingForCaller(dsp as never), true, "a DSP caller still has the first word");
  assert.equal(waitingForCaller(outside as never), false);
  assert.equal(callerSilent(outside as never), true, "so the admin's Resolve is open at once");
});

import { planDepartment } from "./raise-department";
import { submitProblems } from "./raise-submit";

test("a caller who is not a DSP employee is asked no department: the plan is 'none' and the form is not held up by it", () => {
  const caller = whoIsItAbout({ essPasswordType: false, essAffected: undefined, otherMode: true, otherFound: undefined, outsideCaller: { name: "Milan Mandal", org: "CISF" }, me: ME });
  assert.deepEqual(planDepartment([], caller as never), { kind: "none" });
  assert.deepEqual(planDepartment(undefined, caller as never), { kind: "none" }, "even before the department list has arrived");
  assert.deepEqual(planDepartment([], { known: false }), { kind: "waiting" });
});
