// lib/incident-view-rules.test.ts
// What a person may see and do on an incident's page (lib/incident-view-rules.ts).
import test from "node:test";
import assert from "node:assert/strict";
import type { IncidentDTO } from "./types";
import { actionFormKind, finalEntryIndex, formDisabled, commentEditRule, formHoldNote, initialsOf, lifecycle, viewerFlags } from "./incident-view-rules";

const inc = (o: Partial<IncidentDTO> = {}, actions: string[] = []): IncidentDTO => ({
  id: "I1", shiftDate: "", jobTitle: "t", description: "d", priority: "High", status: "Processed", reportedOn: "", assignedTeam: "C&IT", incidentTypeId: "1", requestorId: "2",
  incidentType: { id: "1", name: "NETWORK" }, requestor: { id: "2", role: "standard", name: "R", ticketNo: "111111" },
  auditTrail: actions.map((a, i) => ({ id: String(i), timestamp: "", author: "x", action: a, comment: "", isEdited: false, incidentId: "I1" })), ...o,
});
const as = (role: string, ticketNo = "999999", department: string | null = null) => ({ role, ticketNo, department });

test("the requestor is the person whose ticket number is on the incident; nobody without a ticket number is", () => {
  assert.equal(viewerFlags(as("standard", "111111"), inc()).isRequestor, true);
  assert.equal(viewerFlags(as("standard", "222222"), inc()).isRequestor, false);
  assert.equal(viewerFlags({ role: "standard" }, inc({ requestor: { id: "2", role: "standard", name: "R", ticketNo: undefined as unknown as string } })).isRequestor, false, "two missing numbers are not the same number");
  assert.equal(viewerFlags(null, inc()).showActionArea, false);
});

test("who gets the action area: admins, the requestor, telecom/etl users, and an AMC only once the incident is past New", () => {
  assert.equal(viewerFlags(as("admin"), inc()).showActionArea, true);
  assert.equal(viewerFlags(as("sys_admin"), inc()).isAdmin, true);
  assert.equal(viewerFlags(as("telecom_user"), inc()).showActionArea, true);
  assert.equal(viewerFlags(as("etl"), inc()).showActionArea, true);
  assert.equal(viewerFlags(as("network_amc"), inc({ status: "New" })).showActionArea, false);
  assert.equal(viewerFlags(as("network_amc"), inc({ status: "Processed" })).isAssignedAMC, true);
  assert.equal(viewerFlags(as("biometric_amc"), inc({ status: "Processed" })).isAssignedAMC, false, "a biometric AMC only has biometric incidents");
  assert.equal(viewerFlags(as("biometric_amc"), inc({ status: "Processed", incidentType: { id: "9", name: "BIOMETRIC" } })).isAssignedAMC, true);
  assert.equal(viewerFlags(as("standard", "999999", "Telecom"), inc({ assignedTeam: "Telecom" })).showActionArea, true, "a person of the Telecom department when it is assigned to Telecom");
  assert.equal(viewerFlags(as("standard"), inc()).showActionArea, false);
});

test("the password reset buttons: admin only, when New only by the short way, not when resolved, not twice", () => {
  const ess = { incidentType: { id: "1", name: "ESS PASSWORD" } };
  assert.equal(viewerFlags(as("admin"), inc(ess)).showResetButton, true);
  // New: the short way (lib/quick-reset.ts) opens the button at once when the person raised it for themselves; raised for another person, the first reply comes first
  assert.equal(viewerFlags(as("admin"), inc({ ...ess, status: "New" })).showResetButton, true);
  assert.equal(viewerFlags(as("admin"), inc({ ...ess, status: "New" })).quickReset, "ess");
  assert.equal(viewerFlags(as("admin"), inc({ ...ess, status: "New", affectedTicketNo: "441179" })).showResetButton, false);
  assert.equal(viewerFlags(as("admin"), inc({ ...ess, status: "New", affectedTicketNo: "441179" })).quickReset, null);
  assert.equal(viewerFlags(as("admin"), inc({ incidentType: { id: "2", name: "NETWORK" }, status: "New" })).quickReset, null);
  assert.equal(viewerFlags(as("standard", "111111"), inc({ ...ess, status: "New" })).quickReset, null);
  assert.equal(viewerFlags(as("admin"), inc(ess)).quickReset, null, "not New: the ordinary buttons");
  assert.equal(viewerFlags(as("admin"), inc({ ...ess, status: "Resolved" })).showResetButton, false);
  assert.equal(viewerFlags(as("admin"), inc(ess), true).showResetButton, false, "being resolved right now counts as resolved");
  assert.equal(viewerFlags(as("admin"), inc(ess, ["Password Reset"])).showResetButton, false);
  assert.equal(viewerFlags(as("standard", "111111"), inc(ess)).showResetButton, false);
  const sap = { incidentType: { id: "5", name: "SAP PASSWORD RESET" } };
  assert.equal(viewerFlags(as("sys_admin"), inc(sap)).showSapResetButton, true);
  assert.equal(viewerFlags(as("sys_admin"), inc(sap, ["SAP Password Reset"])).showSapResetButton, false);
  assert.equal(viewerFlags(as("sys_admin"), inc(sap)).showResetButton, false);
});

test("the requestor confirms a Resolved incident and may close a Processed one, never both", () => {
  const me = as("standard", "111111");
  const r = viewerFlags(me, inc({ status: "Resolved" }));
  assert.deepEqual([r.canUserConfirm, r.canUserClose], [true, false]);
  const p = viewerFlags(me, inc({ status: "Processed" }));
  assert.deepEqual([p.canUserConfirm, p.canUserClose], [false, true]);
  const n = viewerFlags(me, inc({ status: "New" }));
  assert.deepEqual([n.canUserConfirm, n.canUserClose], [false, false]);
});

test("which form: admin, then telecom, etl, amc, requestor; none for others", () => {
  const k = (role: string, o: Partial<IncidentDTO> = {}, t = "999999") => actionFormKind(viewerFlags(as(role, t), inc(o)));
  assert.equal(k("admin"), "admin");
  assert.equal(k("telecom_user"), "telecom");
  assert.equal(k("etl"), "etl");
  assert.equal(k("network_amc"), "amc");
  assert.equal(k("standard", {}, "111111"), "requestor");
  assert.equal(k("standard"), null);
  assert.equal(k("admin", {}, "111111"), "admin", "an admin who raised it still gets the admin form");
});

test("the form is greyed out: admin while with a team or finished; a requestor while New or after a re-open; a team user when finished", () => {
  const d = (role: string, o: Partial<IncidentDTO> = {}, actions: string[] = [], t = "999999") => { const i = inc(o, actions); return formDisabled(viewerFlags(as(role, t), i), i); };
  for (const s of ["Pending Telecom Action", "Pending ETL Action", "Resolved", "Closed"]) assert.equal(d("admin", { status: s }), true, s);
  assert.equal(d("admin", { status: "Processed" }), false);
  assert.equal(d("standard", { status: "New" }, [], "111111"), true);
  assert.equal(d("standard", { status: "Processed" }, [], "111111"), false);
  assert.equal(d("standard", { status: "Processed" }, ["re_open"], "111111"), true);
  assert.equal(d("telecom_user", { status: "Resolved" }), true);
  assert.equal(d("etl", { status: "Closed" }), true);
  assert.equal(d("etl", { status: "Pending ETL Action" }), false);
  assert.equal(d("network_amc", { status: "Pending Telecom Action" }), true);
  assert.equal(d("network_amc", { status: "Processed" }), false);
});

test("the progress line: four steps, the pending states word the second, a reopened incident goes back", () => {
  const s = (status: string) => lifecycle(status).map((x) => x.state).join(",");
  assert.equal(s("New"), "current,upcoming,upcoming,upcoming");
  assert.equal(s("Processed"), "done,current,upcoming,upcoming");
  assert.equal(s("Resolved"), "done,done,current,upcoming");
  assert.equal(s("Closed"), "done,done,done,current");
  assert.equal(lifecycle("Pending ETL Action")[1].label, "Pending ETL Action");
  assert.equal(lifecycle("Processed")[1].label, "In progress");
});

test("the final entry of the trail is the last one that resolves or closes", () => {
  assert.equal(finalEntryIndex([]), -1);
  assert.equal(finalEntryIndex([{ action: "Action Taken" }, { action: "Resolved" }, { action: "Action Taken" }]), 1);
  assert.equal(finalEntryIndex([{ action: "Resolved" }, { action: "Re-open" }, { action: "Accepted & Closed" }]), 2);
});

test("the note above a held form says why, and is absent when the form is open", () => {
  assert.equal(formHoldNote("admin", { status: "Processed" }, false), null);
  assert.match(formHoldNote("admin", { status: "Pending Telecom Action" }, true)!, /Telecom/);
  assert.match(formHoldNote("admin", { status: "Pending ETL Action" }, true)!, /ETL/);
  assert.match(formHoldNote("etl", { status: "Closed" }, true)!, /closed/);
  assert.match(formHoldNote("requestor", { status: "New" }, true)!, /processed your incident/);
  assert.match(formHoldNote("requestor", { status: "Processed" }, true)!, /re-opened/);
  assert.equal(formHoldNote(null, { status: "New" }, true), null);
});

test("initials: first letters of the first and last word; one word gives one letter; nothing gives a question mark", () => {
  assert.equal(initialsOf("Mohd Anwar Ullah"), "MU");
  assert.equal(initialsOf("  soumen  banerjee "), "SB");
  assert.equal(initialsOf("Admin"), "A");
  assert.equal(initialsOf(""), "?");
  assert.equal(initialsOf(null), "?");
});

test("a comment may be edited by its author, once, while Processed, never a password reset", () => {
  const e = { action: "Action Taken", author: "Anwar", isEdited: false };
  assert.equal(commentEditRule(e, "Anwar", "Processed").allowed, true);
  assert.equal(commentEditRule(e, "Someone", "Processed").allowed, false);
  assert.equal(commentEditRule(e, null, "Processed").allowed, false);
  assert.equal(commentEditRule({ ...e, isEdited: true }, "Anwar", "Processed").why, "Already edited once");
  assert.equal(commentEditRule(e, "Anwar", "Resolved").why, "Cannot edit unless status is Processed");
  assert.equal(commentEditRule({ ...e, action: "Password Reset" }, "Anwar", "Processed").allowed, false);
  assert.equal(commentEditRule({ ...e, action: "SAP Password Reset" }, "Anwar", "Processed").allowed, false);
});
