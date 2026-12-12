// lib/sp-admin-referral.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/sp-admin-referral.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { adminMayNotAct, adminMayNotSee, canReferToSpAdmin, isReferredToSpAdmin, isSystemType, referralProblem, referredBy, reasonProblem, systemTypeProblem } from "./sp-admin-referral";
import { canUpdateIncident, canViewIncident } from "./incident-access";
import { updateProblem } from "./incident-update-rules";
import { formDisabled, formHoldNote, viewerFlags } from "./incident-view-rules";
import type { IncidentDTO } from "./types";

const general = (o: Record<string, unknown> = {}) => ({ id: "I1", status: "Processed", assignedTeam: "C&IT", incidentType: { name: "PRINTERS" }, requestor: { ticketNo: "111111" }, auditTrail: [], ...o });
const system = (o: Record<string, unknown> = {}) => general({ incidentType: { name: "SAP FUNCTIONAL - FI" }, ...o });
const referred = (o: Record<string, unknown> = {}) => general({ assignedTeam: "SP Admin", auditTrail: [{ id: "e1", action: "Referred to SP Admin", author: "Anil Admin", comment: "x", timestamp: "2026-12-12T10:00:00Z" }], ...o });
const admin = { role: "admin", ticketNo: "400001" } as never;
const sp = { role: "sys_admin", ticketNo: "400002" } as never;

test("the system types include web application development, a general type does not", () => {
  assert.equal(isSystemType("WEB APPLICATION DEVELOPMENT"), true);
  assert.equal(isSystemType("sap functional - fi"), true);
  assert.equal(isSystemType("PRINTERS"), false);
});

test("an admin cannot see a system incident (404), the SP Admin can, the admin can still see their own", () => {
  assert.equal(adminMayNotSee("admin", "SAP FUNCTIONAL", false), true);
  assert.equal(adminMayNotSee("admin", "SAP FUNCTIONAL", true), false);
  assert.equal(adminMayNotSee("sys_admin", "SAP FUNCTIONAL", false), false);
  const seen = canViewIncident(admin, system() as never);
  assert.deepEqual(seen.ok === false && seen.status, 404);
  assert.equal(canViewIncident(sp, system() as never).ok, true);
  assert.equal(canViewIncident(admin, general() as never).ok, true);
  assert.equal(canViewIncident({ role: "admin", ticketNo: "111111" } as never, system() as never).ok, true);
});

test("the button is offered only to an admin, on an accepted general incident not yet handed over", () => {
  assert.equal(canReferToSpAdmin("admin", general() as never), true);
  assert.equal(canReferToSpAdmin("sys_admin", general() as never), false);
  assert.equal(canReferToSpAdmin("admin", general({ status: "New" }) as never), false);
  assert.equal(canReferToSpAdmin("admin", general({ status: "Resolved" }) as never), false);
  assert.equal(canReferToSpAdmin("admin", system() as never), false);
  assert.equal(canReferToSpAdmin("admin", referred() as never), false);
  assert.equal(canReferToSpAdmin("standard", general() as never), false);
});

test("the server's rules for the referral: who, which incident, a reason", () => {
  const ok = { role: "admin", incident: general() as never, reason: "Needs the web team and server access" };
  assert.equal(referralProblem(ok), null);
  assert.match(referralProblem({ ...ok, reason: "ok" }) ?? "", /reason/i);
  assert.match(referralProblem({ ...ok, role: "sys_admin" }) ?? "", /already yours/);
  assert.match(referralProblem({ ...ok, role: "etl" }) ?? "", /Only an admin/);
  assert.match(referralProblem({ ...ok, incident: system() as never }) ?? "", /system incident/);
  assert.match(referralProblem({ ...ok, incident: general({ status: "New" }) as never }) ?? "", /first reply/);
  assert.match(referralProblem({ ...ok, incident: referred() as never }) ?? "", /already been referred/);
  assert.equal(reasonProblem("two words"), reasonProblem("two words"));
  assert.notEqual(reasonProblem("two words"), null);
  assert.equal(reasonProblem("three words here"), null);
});

test("through updateProblem: the referral needs a reason; the team and the action cannot be set any other way; an admin cannot pick a system type", () => {
  const base = { role: "admin", status: "Processed", trail: [], incident: general() as never };
  assert.equal(updateProblem({ ...base, body: { referToSpAdmin: true, comment: "web team must look at this" } }), null);
  assert.match(updateProblem({ ...base, body: { referToSpAdmin: true, comment: "" } }) ?? "", /reason/i);
  assert.match(updateProblem({ ...base, body: { assignedTeam: "SP Admin", comment: "hand over please now" } }) ?? "", /Refer to SP Admin/);
  assert.match(updateProblem({ ...base, body: { action: "Referred to SP Admin", comment: "hand over please now" } }) ?? "", /own form/);
  assert.match(updateProblem({ ...base, body: { newType: "JAGRITI", comment: "moved it to the system side" } }) ?? "", /Refer to SP Admin/);
  assert.equal(updateProblem({ ...base, role: "sys_admin", body: { newType: "JAGRITI", comment: "moved it to the system side" } }), null);
  assert.equal(systemTypeProblem("admin", "PRINTERS"), null);
});

test("after the referral the admin can read the incident but not change it; the SP Admin can", () => {
  assert.equal(isReferredToSpAdmin(referred() as never), true);
  assert.equal(isReferredToSpAdmin(general() as never), false);
  assert.equal(referredBy(referred() as never), "Anil Admin");
  assert.equal(adminMayNotAct("admin", referred() as never, false), true);
  assert.equal(adminMayNotAct("admin", referred() as never, true), false);
  assert.equal(adminMayNotAct("sys_admin", referred() as never, false), false);
  assert.equal(canViewIncident(admin, referred() as never).ok, true);
  const refused = canUpdateIncident(admin, referred() as never, { comment: "more news" });
  assert.deepEqual(refused.ok === false && refused.status, 403);
  assert.equal(canUpdateIncident(sp, referred() as never, { comment: "on it" }).ok, true);
  assert.equal(canUpdateIncident(admin, general() as never, { comment: "on it" }).ok, true);
});

test("the screens: the admin's form is on hold with a note, the SP Admin's is open; the button follows the rule", () => {
  const inc = referred() as unknown as IncidentDTO;
  const fa = viewerFlags({ role: "admin", ticketNo: "400001" }, inc);
  const fs = viewerFlags({ role: "sys_admin", ticketNo: "400002" }, inc);
  assert.equal(fa.referredToSpAdmin, true);
  assert.equal(fa.canReferToSpAdmin, false);
  assert.equal(formDisabled(fa, inc), true);
  assert.equal(formDisabled(fs, inc), false);
  assert.match(formHoldNote("admin", inc, true) ?? "", /SP Admin/);
  const fresh = general() as unknown as IncidentDTO;
  assert.equal(viewerFlags({ role: "admin", ticketNo: "400001" }, fresh).canReferToSpAdmin, true);
  assert.equal(formDisabled(viewerFlags({ role: "admin", ticketNo: "400001" }, fresh), fresh), false);
});

