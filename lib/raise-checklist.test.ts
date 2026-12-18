// lib/raise-checklist.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/raise-checklist.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { buildChecklist, type ChecklistInput } from "./raise-checklist";
import { initialFormState } from "@/components/raise/constants";

const base: ChecklistInput = {
  formData: initialFormState,
  ctx: { isExecutive: false, userTicketNo: "111111", userSailPNo: "123456", foundUser: null, sapUserMode: "" },
  isEssPasswordType: false,
  isSapIncidentType: false,
  sapUserMode: "",
  sapSingleConfirmed: false,
  sapMultiUserId: "",
  isCheckingSapId: false,
  sapIdBlockedByDirectory: false,
  sapIdVerifiedSafe: false,
  sapMultiLockStatus: "",
  sapMultiAction: "",
  isConnectivityType: false,
  connectivityReady: false,
  isBiometricType: false,
  biometricReady: false,
  isCctvType: false,
  cctvReady: false,
  forOtherByAdmin: false,
  affectedFound: false,
};
const filled = { ...initialFormState, incidentType: "Network", department: "d1", location: "BF", contactNumber: "42046", jobTitle: "Slow", description: "It is slow" };
const labels = (i: ChecklistInput) => buildChecklist(i).map((x) => x.label);

test("an empty form has the five plain lines, none done", () => {
  const items = buildChecklist(base);
  assert.deepEqual(items.map((x) => x.label), ["Incident Type", "Department & Location", "Contact Number (PAX / CUG)", "Job Title", "Detailed Description"]);
  assert.ok(items.every((x) => !x.done));
});

test("a filled form has every line done; an executive is asked for a CUG", () => {
  assert.ok(buildChecklist({ ...base, formData: filled }).every((x) => x.done));
  assert.equal(buildChecklist({ ...base, ctx: { ...base.ctx, isExecutive: true } })[2].label, "Contact Number (CUG)");
});

test("a job title over 25 letters is not done", () => {
  assert.equal(buildChecklist({ ...base, formData: { ...filled, jobTitle: "x".repeat(26) } }).find((x) => x.label === "Job Title")?.done, false);
});

test("the extra line of the incident type sits second, and an administrator's 'Affected Employee' first", () => {
  assert.deepEqual(labels({ ...base, isEssPasswordType: true }).slice(0, 3), ["Incident Type", "Target Ticket No.", "Department & Location"]);
  assert.deepEqual(labels({ ...base, isConnectivityType: true }).slice(0, 2), ["Incident Type", "Connectivity Triage"]);
  assert.deepEqual(labels({ ...base, isBiometricType: true }).slice(0, 2), ["Incident Type", "Biometric Self-Check"]);
  assert.deepEqual(labels({ ...base, forOtherByAdmin: true }).slice(0, 2), ["Affected Employee", "Incident Type"]);
  assert.equal(buildChecklist({ ...base, forOtherByAdmin: true, affectedFound: true })[0].done, true);
});

test("the triage lines follow the self-checks", () => {
  assert.equal(buildChecklist({ ...base, isConnectivityType: true, connectivityReady: true })[1].done, true);
  assert.equal(buildChecklist({ ...base, isBiometricType: true })[1].done, false);
  assert.deepEqual(labels({ ...base, isCctvType: true }).slice(0, 2), ["Incident Type", "CCTV Self-Check"]);
  assert.equal(buildChecklist({ ...base, isCctvType: true })[1].done, false);
  assert.equal(buildChecklist({ ...base, isCctvType: true, cctvReady: true })[1].done, true);
});

test("the SAP line is named after the mode and done by its own rules", () => {
  const sap = { ...base, isSapIncidentType: true };
  assert.equal(buildChecklist(sap)[1].label, "SAP Account Type");
  assert.equal(buildChecklist(sap)[1].done, false);
  const single = buildChecklist({ ...sap, sapUserMode: "single", sapSingleConfirmed: true })[1];
  assert.deepEqual([single.label, single.done], ["Security Confirmation", true]);
  const multi = { ...sap, sapUserMode: "multi" as const, sapMultiUserId: "SHARED01", sapIdVerifiedSafe: true, sapMultiLockStatus: "locked" as const, sapMultiAction: "unlock_only" as const };
  assert.deepEqual([buildChecklist(multi)[1].label, buildChecklist(multi)[1].done], ["Multi-User ID & Lock Rules", true]);
  assert.equal(buildChecklist({ ...multi, sapIdVerifiedSafe: false })[1].done, false, "the directory check has not cleared the ID");
  assert.equal(buildChecklist({ ...multi, isCheckingSapId: true })[1].done, false);
  assert.equal(buildChecklist({ ...multi, sapIdBlockedByDirectory: true })[1].done, false);
  assert.equal(buildChecklist({ ...multi, sapMultiLockStatus: "not_locked" })[1].done, false);
  assert.equal(buildChecklist({ ...multi, sapMultiAction: "" })[1].done, false);
});

test("for a caller who is not a DSP employee the first line says Caller and is done once name and organisation are given", () => {
  const items = buildChecklist({ ...base, forOtherByAdmin: true, outsideCaller: true, affectedFound: true });
  assert.equal(items[0].label, "Caller (not DSP)");
  assert.equal(items[0].done, true);
});

test("a caller who is not a DSP employee has a Location line instead of Department & Location", () => {
  const labels2 = buildChecklist({ ...base, forOtherByAdmin: true, outsideCaller: true, affectedFound: true }).map((i) => i.label);
  assert.ok(labels2.includes("Location") && !labels2.includes("Department & Location"));
});
