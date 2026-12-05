// lib/incident-access.test.mjs
// Run: node --test lib/incident-access.test.mjs
// The rules of lib/incident-access.js: who may see an incident, who may change it, who may edit an audit comment. The people and incidents are invented.
import test from "node:test";
import assert from "node:assert/strict";
import { canViewIncident, canUpdateIncident, canEditAuditEntry } from "./incident-access.ts";

const person = (role, ticketNo, name = "N" + ticketNo) => ({ role, ticketNo, name });
const admin = person("admin", "100001");
const sysAdmin = person("sys_admin", "100002");
const raiser = person("standard", "200001");
const other = person("standard", "200002");
const telecom = person("telecom_user", "300001");
const etl = person("etl", "300002");
const netAmc = person("network_amc", "network.amc");
const bioAmc = person("biometric_amc", "biometric.amc");

const inc = (over = {}) => ({
  id: "I1", status: "Processed", assignedTeam: "C&IT", incidentType: { name: "INTERNET" }, requestor: { ticketNo: "200001" }, ...over,
});
const network = (status, team = "C&IT") => inc({ status, assignedTeam: team, incidentType: { name: "NETWORK" } });

test("nobody signed in sees nothing, and a missing incident is a 404", () => {
  assert.equal(canViewIncident(null, inc()).status, 401);
  assert.equal(canViewIncident(admin, null).status, 404);
});

test("admins and sys admins see every incident; the person who raised it sees it; a different employee does not (404, not 403)", () => {
  assert.equal(canViewIncident(admin, inc()).ok, true);
  assert.equal(canViewIncident(sysAdmin, inc()).ok, true);
  assert.equal(canViewIncident(raiser, inc()).ok, true);
  const r = canViewIncident(other, inc());
  assert.equal(r.ok, false); assert.equal(r.status, 404);
});

test("Telecom sees only network incidents referred to it (pending, resolved or closed)", () => {
  assert.equal(canViewIncident(telecom, network("Pending Telecom Action", "Telecom")).ok, true);
  assert.equal(canViewIncident(telecom, network("Closed", "Telecom")).ok, true);
  assert.equal(canViewIncident(telecom, network("Processed")).ok, false);
  assert.equal(canViewIncident(telecom, inc({ status: "Pending Telecom Action", assignedTeam: "Telecom" })).ok, false);
});

test("ETL sees only PC & PERIPHERALS incidents referred to it", () => {
  const pc = (status) => inc({ status, incidentType: { name: "pc & peripherals" } });
  assert.equal(canViewIncident(etl, pc("Pending ETL Action")).ok, true);
  assert.equal(canViewIncident(etl, pc("Processed")).ok, false);
  assert.equal(canViewIncident(etl, network("Pending ETL Action")).ok, false);
});

test("the network vendor never sees a New incident; the biometric vendor sees only Biometric ones that were processed", () => {
  assert.equal(canViewIncident(netAmc, network("New")).ok, false);
  assert.equal(canViewIncident(netAmc, network("Processed")).ok, true);
  assert.equal(canViewIncident(netAmc, inc({ status: "Processed" })).ok, false);
  const bio = (status) => inc({ status, incidentType: { name: "BIOMETRIC" } });
  assert.equal(canViewIncident(bioAmc, bio("Processed")).ok, true);
  assert.equal(canViewIncident(bioAmc, bio("New")).ok, false);
  assert.equal(canViewIncident(bioAmc, bio("Pending Telecom Action")).ok, false);
});

test("an admin may change anything of an incident", () => {
  assert.equal(canUpdateIncident(admin, inc(), { comment: "x", newType: "NETWORK", newPriority: "High", telecomTasks: ["a"] }).ok, true);
  assert.equal(canUpdateIncident(sysAdmin, inc(), { action: "UNLOCK_TYPE" }).ok, true);
});

test("a different employee cannot change an incident they did not raise (the open hole of the old route)", () => {
  const r = canUpdateIncident(other, inc(), { status: "Closed", comment: "x" });
  assert.equal(r.ok, false); assert.equal(r.status, 404);
});

test("the person who raised it may comment, close, accept a resolution and re-open it", () => {
  assert.equal(canUpdateIncident(raiser, inc(), { comment: "still slow" }).ok, true);
  assert.equal(canUpdateIncident(raiser, inc(), { action: "close", status: "Closed", comment: "x", closingReason: "fixed itself" }).ok, true);
  assert.equal(canUpdateIncident(raiser, inc({ status: "Resolved" }), { action: "accept_close", status: "Closed", comment: "x", rating: 4 }).ok, true);
  assert.equal(canUpdateIncident(raiser, inc({ status: "Resolved" }), { action: "re_open", status: "Processed", rating: null, comment: "x" }).ok, true);
});

test("the person who raised it cannot resolve it, change its type or priority, refer it, unlock it or hand it to a team", () => {
  for (const body of [
    { status: "Resolved", comment: "x" },
    { newType: "NETWORK", comment: "x" },
    { newPriority: "Low", comment: "x" },
    { telecomTasks: ["a"], comment: "x" },
    { etlTasks: ["a"], comment: "x" },
    { assignedTeam: "Telecom", comment: "x" },
    { action: "UNLOCK_TYPE" },
    { status: "Pending Telecom Action", comment: "x" },
  ]) assert.equal(canUpdateIncident(raiser, inc(), body).ok, false, JSON.stringify(body));
});

test("a closed incident cannot be re-opened by its requestor, and a New one cannot be closed", () => {
  assert.equal(canUpdateIncident(raiser, inc({ status: "Closed" }), { status: "Processed", comment: "x" }).ok, false);
  assert.equal(canUpdateIncident(raiser, inc({ status: "New" }), { status: "Closed", comment: "x" }).ok, false);
});

test("Telecom and ETL may comment and resolve their referral, and nothing else", () => {
  const t = network("Pending Telecom Action", "Telecom");
  assert.equal(canUpdateIncident(telecom, t, { comment: "done on site" }).ok, true);
  assert.equal(canUpdateIncident(telecom, t, { action: "resolve", status: "Resolved", rating: 3, comment: "x" }).ok, true);
  assert.equal(canUpdateIncident(telecom, t, { status: "Closed", comment: "x" }).ok, false);
  assert.equal(canUpdateIncident(telecom, t, { newType: "INTERNET", comment: "x" }).ok, false);
  assert.equal(canUpdateIncident(telecom, t, { action: "UNLOCK_TYPE" }).ok, false);
  const e = inc({ status: "Pending ETL Action", incidentType: { name: "PC & PERIPHERALS" } });
  assert.equal(canUpdateIncident(etl, e, { action: "resolve", status: "Resolved", comment: "x" }).ok, true);
  assert.equal(canUpdateIncident(etl, e, { newPriority: "High", comment: "x" }).ok, false);
});

test("a vendor can only write a comment", () => {
  assert.equal(canUpdateIncident(netAmc, network("Processed"), { comment: "engineer sent" }).ok, true);
  assert.equal(canUpdateIncident(netAmc, network("Processed"), { status: "Resolved", comment: "x" }).ok, false);
  assert.equal(canUpdateIncident(netAmc, network("Processed"), { newType: "INTERNET" }).ok, false);
  assert.equal(canUpdateIncident(bioAmc, inc({ status: "Processed", incidentType: { name: "BIOMETRIC" } }), { status: "Closed" }).ok, false);
});

test("an unknown role may do nothing", () => {
  assert.equal(canUpdateIncident(person("visitor", "1"), inc(), { comment: "x" }).ok, false);
});

const entry = (over = {}) => ({ id: "E1", incidentId: "I1", author: "N100001", action: "Action Taken", isEdited: false, ...over });

test("an audit comment can be edited only by its author, once, while the incident is Processed, and never a password-reset line", () => {
  assert.equal(canEditAuditEntry(admin, inc(), entry()).ok, true);
  assert.equal(canEditAuditEntry(admin, inc(), entry({ author: "somebody else" })).ok, false);
  assert.equal(canEditAuditEntry(admin, inc(), entry({ isEdited: true })).ok, false);
  assert.equal(canEditAuditEntry(admin, inc({ status: "Resolved" }), entry()).ok, false);
  assert.equal(canEditAuditEntry(admin, inc(), entry({ action: "Password Reset" })).ok, false);
});

test("an audit comment of another incident, or from a person who cannot see the incident, cannot be edited", () => {
  assert.equal(canEditAuditEntry(admin, inc(), entry({ incidentId: "I2" })).ok, false);
  const stranger = person("standard", "200002", "N100001"); // same name on purpose: the name alone is not enough
  assert.equal(canEditAuditEntry(stranger, inc(), entry()).ok, false);
  assert.equal(canEditAuditEntry(null, inc(), entry()).status, 401);
});

test("a requestor can re-open only from Resolved: not from New, Pending Telecom/ETL or Closed", () => {
  for (const status of ["New", "Pending Telecom Action", "Pending ETL Action", "Closed"]) {
    assert.equal(canUpdateIncident(raiser, inc({ status }), { status: "Processed", comment: "x" }).ok, false, status);
  }
  assert.equal(canUpdateIncident(raiser, inc({ status: "Resolved" }), { status: "Processed", comment: "x" }).ok, true);
});

test("neither an ESS nor a SAP password-reset line can be edited", () => {
  const processed = inc({ status: "Processed" });
  const entry = (action) => ({ id: "E1", incidentId: "I1", author: "Ann Admin", action, isEdited: false });
  const admin = { role: "admin", ticketNo: "300001", name: "Ann Admin" };
  assert.equal(canEditAuditEntry(admin, processed, entry("Action Taken")).ok, true);
  assert.equal(canEditAuditEntry(admin, processed, entry("Password Reset")).ok, false);
  assert.equal(canEditAuditEntry(admin, processed, entry("SAP Password Reset")).ok, false);
});
