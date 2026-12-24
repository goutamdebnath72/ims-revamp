// lib/raise-submit.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/raise-submit.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { buildPayload, submitProblems, trimmedForm, type PayloadInput, type SubmitInput } from "./raise-submit";
import { initialFormState } from "@/components/raise/constants";

const form = { ...initialFormState, incidentType: "Network", department: "C & IT", location: "BLAST FURNACE", jobTitle: "Slow link", description: "  It is slow.  ", contactNumber: "42046" };
const base: SubmitInput = {
  formData: form,
  ctx: { isExecutive: false, userTicketNo: "111111", userSailPNo: "123456", foundUser: null, sapUserMode: "" },
  isExecutive: false,
  forOtherByAdmin: false,
  affectedTicketNoInput: "",
  isSapIncidentType: false,
  sapUserMode: "",
  sapSingleConfirmed: false,
  sapMultiUserId: "",
  isCheckingSapId: false,
  sapIdBlockedByDirectory: false,
  sapMultiLockStatus: "",
  sapMultiAction: "",
  isConnectivityType: false,
  connectivityReady: false,
  isBiometricType: false,
  biometricReady: false,
  isCctvType: false,
  cctvReady: false,
  isCard2Unlocked: true,
  isCard3Unlocked: true,
  paxAnswers: { active: { pax: form.contactNumber, yes: true }, available: { pax: form.contactNumber, yes: true } }, // he said the PAX works and he will be available at it
};
const pay: PayloadInput = {
  formData: form,
  isExecutive: false,
  paxHere: ["42046"],
  paxAnswers: { active: null, available: null },
  isSapIncidentType: false,
  sapUserMode: "",
  sapMultiUserId: "",
  sapMultiLockStatus: "",
  sapMultiAction: "",
  userSailPNo: "123456",
  isConnectivityType: false,
  connectivitySummaryLines: [],
  isBiometricType: false,
  biometricSummaryLines: [],
  isCctvType: false,
  cctvSummaryLines: [],
};

test("a complete form is ready and has no problems", () => {
  const r = submitProblems(base);
  assert.deepEqual(r.errors, {});
  assert.equal(r.ready, true);
});

test("the cards are checked in order: a problem on the first card hides the later ones", () => {
  const r = submitProblems({ ...base, formData: { ...form, department: "", jobTitle: "", contactNumber: "" } });
  assert.equal(r.ready, false);
  assert.deepEqual(Object.keys(r.errors), ["department"]);
});

test("a locked second card stops the check even when the first card is fine", () => {
  const r = submitProblems({ ...base, formData: { ...form, jobTitle: "" }, isCard2Unlocked: false });
  assert.equal(r.ready, false);
  assert.deepEqual(r.errors, {});
});

test("the second card asks for the job title and description; the third for a valid contact number", () => {
  assert.deepEqual(Object.keys(submitProblems({ ...base, formData: { ...form, jobTitle: "", description: "" } }).errors).sort(), ["description", "jobTitle"]);
  assert.deepEqual(Object.keys(submitProblems({ ...base, formData: { ...form, contactNumber: "12" } }).errors), ["contactNumber"]);
});

test("the job title stays at 35 characters", () => {
  assert.ok(submitProblems({ ...base, formData: { ...form, jobTitle: "x".repeat(36) } }).errors.jobTitle);
  assert.equal(submitProblems({ ...base, formData: { ...form, jobTitle: "x".repeat(35) } }).ready, true);
});

test("an executive's typed area PAX must be a PAX and confirmed working", () => {
  const exec = { ...base, isExecutive: true, ctx: { ...base.ctx, isExecutive: true }, formData: { ...form, contactNumber: "9434791234", areaPax: "42046" } };
  assert.ok(submitProblems(exec).errors.areaPax, "typed but not confirmed");
  assert.equal(submitProblems({ ...exec, formData: { ...exec.formData, areaPaxConfirmed: true } }).ready, true);
});

test("a single-user SAP request needs the policy confirmed; a group user one needs its ID, the red lock and an action", () => {
  const sap = { ...base, isSapIncidentType: true, formData: { ...form, incidentType: "SAP Password" } };
  assert.ok(submitProblems(sap).errors.sapUserMode, "no mode chosen");
  assert.ok(submitProblems({ ...sap, sapUserMode: "single", ctx: { ...base.ctx, sapUserMode: "single" } }).errors.sapSingleConfirmed);
  assert.equal(submitProblems({ ...sap, sapUserMode: "single", sapSingleConfirmed: true, ctx: { ...base.ctx, sapUserMode: "single" } }).ready, true);
  const multi = { ...sap, sapUserMode: "multi" as const, ctx: { ...base.ctx, sapUserMode: "multi" as const } };
  const e = submitProblems(multi).errors;
  assert.ok(e.sapMultiUserId && e.sapMultiLockStatus);
  assert.ok(submitProblems({ ...multi, sapMultiUserId: "SHARED01", sapMultiLockStatus: "locked" }).errors.sapMultiAction);
  assert.equal(submitProblems({ ...multi, sapMultiUserId: "SHARED01", sapMultiLockStatus: "locked", sapMultiAction: "unlock_only" }).ready, true);
  assert.match(submitProblems({ ...multi, sapMultiUserId: "SHARED01", sapMultiLockStatus: "locked", sapMultiAction: "unlock_only", isCheckingSapId: true }).errors.sapMultiUserId, /Verifying/);
  assert.match(submitProblems({ ...multi, sapMultiUserId: "SHARED01", sapMultiLockStatus: "locked", sapMultiAction: "unlock_only", sapIdBlockedByDirectory: true }).errors.sapMultiUserId, /cannot be used here/);
});

test("the connectivity and biometric self-checks must be completed (or skipped) first", () => {
  assert.ok(submitProblems({ ...base, isConnectivityType: true }).errors.connectivityCheck);
  assert.equal(submitProblems({ ...base, isConnectivityType: true, connectivityReady: true }).ready, true);
  assert.ok(submitProblems({ ...base, isBiometricType: true }).errors.biometricCheck);
});

test("the CCTV camera check must be answered first", () => {
  assert.ok(submitProblems({ ...base, isCctvType: true }).errors.cctvCheck);
  assert.equal(submitProblems({ ...base, isCctvType: true, cctvReady: true }).ready, true);
});

test("an administrator raising for another person needs that person found", () => {
  assert.ok(submitProblems({ ...base, forOtherByAdmin: true, affectedTicketNoInput: "222222" }).errors.affectedTicketNoInput);
});

test("an ESS password request needs the affected ticket, and not the sender's own", () => {
  const ess = { ...base, formData: { ...form, incidentType: "ESS Password", affectedTicketNo: "111111" } };
  assert.ok(submitProblems(ess).errors.affectedTicketNo);
  assert.equal(submitProblems({ ...ess, formData: { ...ess.formData, affectedTicketNo: "222222" } }).ready, true);
});

test("the payload carries the trimmed fields, and the PAX answers, and a sighting only for an active number", () => {
  const p = buildPayload(pay);
  assert.equal(p.description, "It is slow.\n\nContact PAX: PAX 42046 | PAX Active: Yes | Available For C&IT Call: No", "both answers travel with the incident");
  assert.equal(p.paxListed, true, "the number is on offer for the place");
  assert.equal("areaPax" in p, false);
  assert.equal(buildPayload({ ...pay, formData: { ...form, contactNumber: "42099" } }).paxListed, false);
  assert.equal(buildPayload({ ...pay, formData: { ...form, contactNumber: "42099" }, paxAnswers: { active: { pax: "42099", yes: true }, available: { pax: "42099", yes: true } } }).paxListed, true);
  assert.match(buildPayload({ ...pay, raisedForOther: true }).description, /PAX Active: Yes \| Available For C&IT Call: No$/, "raised for somebody else: both answers are written too");
  assert.equal(buildPayload({ ...pay, outsideCaller: { name: "A", org: "B" } }).description, "It is slow.", "an outside caller is not asked");
});

test("an executive's confirmed area PAX goes with the incident, an unconfirmed one does not", () => {
  const exec = { ...pay, isExecutive: true, formData: { ...form, contactNumber: "9434791234", areaPax: "42046", areaPaxConfirmed: true } };
  assert.equal(buildPayload(exec).areaPax, "42046");
  assert.equal(buildPayload(exec).areaPaxConfirmed, true);
  assert.equal("areaPax" in buildPayload({ ...exec, formData: { ...exec.formData, areaPaxConfirmed: false } }), false);
});

test("the SAP, connectivity and biometric lines are added to the description in that order", () => {
  // the PAX answers line (tested above) sits right after the person's words; these checks look at the lines after it
  const bare = (d: string) => d.replace(/\n\nContact PAX:[^\n]*/, "");
  const single = buildPayload({ ...pay, isSapIncidentType: true, sapUserMode: "single" });
  assert.equal(bare(single.description), "It is slow.\n\nSAP Account Type: Single User (SAIL P/No: 123456)");
  assert.equal(single.sapUserMode, "single");
  assert.equal(bare(buildPayload({ ...pay, isSapIncidentType: true, sapUserMode: "single", userSailPNo: null }).description), "It is slow.\n\nSAP Account Type: Single User (SAIL P/No: from profile)");
  const multi = buildPayload({ ...pay, isSapIncidentType: true, sapUserMode: "multi", sapMultiUserId: " SHARED01 ", sapMultiLockStatus: "locked", sapMultiAction: "reset_and_unlock" });
  assert.match(multi.description, /Group User \(SAP Sign-in ID: shared01 \| SAP Screen Status: Locked in Red \| Requested Action: Reset password & unlock the ID/);
  assert.deepEqual([multi.sapMultiUserId, multi.sapMultiLockStatus, multi.sapMultiAction], ["SHARED01", "locked", "reset_and_unlock"]);
  const all = buildPayload({ ...pay, isConnectivityType: true, connectivitySummaryLines: ["Ping: ok"], isBiometricType: true, biometricSummaryLines: ["Finger: dry"] });
  assert.equal(bare(all.description), "It is slow.\n\nPing: ok\n\nFinger: dry");
  assert.equal(bare(buildPayload({ ...pay, isCctvType: true, cctvSummaryLines: ["=== CCTV ===", "RESULT: x"] }).description), "It is slow.\n\n=== CCTV ===\nRESULT: x");
  assert.equal(bare(buildPayload({ ...pay, isCctvType: false, cctvSummaryLines: ["x"] }).description), "It is slow.");
  assert.match(single.description, /^It is slow\.\n\nContact PAX: .*\n\nSAP Account Type:/, "the contact line stays when an SAP line follows");
});

test("the person an administrator raises for is named by id", () => {
  assert.equal(buildPayload({ ...pay, affectedUserId: "u-7" }).affectedUserId, "u-7");
  assert.equal("affectedUserId" in buildPayload(pay), false);
});

test("every text field is trimmed", () => {
  const t = trimmedForm({ ...form, location: "  X  ", jobTitle: " y " });
  assert.equal(t.location, "X");
  assert.equal(t.jobTitle, "y");
});

test("an administrator raising for a caller who is not a DSP employee needs a name and an organisation, not a ticket", () => {
  const forCaller = { ...base, forOtherByAdmin: true, affectedTicketNoInput: "" };
  assert.ok(submitProblems({ ...forCaller, outsideCaller: { name: "", org: "CISF" } }).errors.callerName);
  assert.ok(submitProblems({ ...forCaller, outsideCaller: { name: "Milan Mandal", org: "" } }).errors.callerName);
  const ok = submitProblems({ ...forCaller, outsideCaller: { name: "Milan Mandal", org: "CISF" } });
  assert.equal(ok.errors.affectedTicketNoInput, undefined, "no ticket is asked");
  assert.equal(ok.ready, true);
});

test("the payload carries the caller's two parts only when there is one (the server builds the line)", () => {
  assert.equal("callerName" in buildPayload(pay), false);
  const p = buildPayload({ ...pay, outsideCaller: { name: " Milan Mandal ", org: " CISF " } });
  assert.equal(p.callerName, "Milan Mandal");
  assert.equal(p.callerOrg, "CISF");
  assert.equal("jobFrom" in p, false, "a ready-made Job from is never sent");
});

test("a caller who is not a DSP employee is not asked for a department; a DSP employee still is", () => {
  const noDept = { ...base, formData: { ...form, department: "" }, forOtherByAdmin: true };
  assert.equal(submitProblems({ ...noDept, outsideCaller: { name: "Milan Mandal", org: "CISF" } }).errors.department, undefined);
  assert.ok(submitProblems({ ...noDept, affectedTicketNoInput: "222222" }).errors.department);
});

test("a dead PAX, or a person who will not be at the number, cannot submit; he must give another", () => {
  const dead = { ...base, paxAnswers: { active: { pax: "42046", yes: false }, available: { pax: "42046", yes: true } } };
  assert.match(submitProblems(dead).errors.paxActive ?? "", /another PAX \(or the CUG number of a relevant executive\) that works/);
  assert.equal(submitProblems(dead).ready, false);
  const notThere = { ...base, paxAnswers: { active: { pax: "42046", yes: true }, available: { pax: "42046", yes: false } } };
  assert.match(submitProblems(notThere).errors.paxAvailable ?? "", /another PAX \(or the CUG number of a relevant executive\) where you will be/);
  assert.equal(submitProblems({ ...base, paxAnswers: { active: null, available: null } }).ready, false, "not answered is not allowed either");
  assert.equal(submitProblems({ ...notThere, raisedForOther: true }).ready, false, "raised for somebody else the raiser must confirm the person is available too");
  assert.equal(submitProblems({ ...base, raisedForOther: true }).ready, true, "and then it can go");
  assert.equal(submitProblems({ ...dead, outsideCaller: { name: "A", org: "B" } }).errors.paxActive, undefined, "an outside caller is the administrator's to ask by voice");
  assert.equal(submitProblems({ ...base, formData: { ...form, contactNumber: "9434791234" }, paxAnswers: { active: null, available: null } }).errors.paxAvailable !== undefined, true, "a relevant executive's CUG needs the second yes");
});

test("the Submit button stays off until every rule is met (owner, 2026-12-23): it reads the same live check that a press runs", async () => {
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const form = readFileSync(join(process.cwd(), "components", "raise", "RaiseIncidentForm.tsx"), "utf8");
  assert.match(form, /disabled=\{!submitProblemsNow\.ready \|\| isSubmitting\}/);
  assert.match(form, /const \{ errors: found, ready \} = submitProblemsNow;/);
});
