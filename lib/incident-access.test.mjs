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
// The two vendors see an incident only after the admin referred it to them (lib/troubleshooting.ts), so the helpers below carry that entry unless a test says otherwise.
const REFERRED = [{ id: "R1", action: "Referred to Vendor", comment: "Referred to the vendor.", timestamp: "2026-12-14T10:00:00Z" }];
const network = (status, team = "C&IT", auditTrail = REFERRED) => inc({ status, assignedTeam: team, incidentType: { name: "NETWORK" }, auditTrail });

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
  const bio = (status) => inc({ status, incidentType: { name: "BIOMETRIC" }, auditTrail: REFERRED });
  assert.equal(canViewIncident(bioAmc, bio("Processed")).ok, true);
  assert.equal(canViewIncident(bioAmc, bio("New")).ok, false);
  assert.equal(canViewIncident(bioAmc, bio("Pending Telecom Action")).ok, false);
});

test("a vendor sees an incident only after the admin referred it to the vendor; one raised before the rule began stays visible", () => {
  assert.equal(canViewIncident(netAmc, network("Processed", "C&IT", [])).ok, false);
  assert.equal(canViewIncident(netAmc, network("Processed", "C&IT", REFERRED)).ok, true);
  assert.equal(canViewIncident(bioAmc, inc({ status: "Processed", incidentType: { name: "BIOMETRIC" }, auditTrail: [] })).ok, false);
  assert.equal(canViewIncident(netAmc, { ...network("Processed", "C&IT", []), reportedOn: "2026-12-01T10:00:00Z" }).ok, true);
});

test("an admin may change anything of an incident", () => {
  assert.equal(canUpdateIncident(admin, inc(), { comment: "x", newType: "NETWORK", newPriority: "High", telecomTasks: ["a"] }).ok, true);
  assert.equal(canUpdateIncident(sysAdmin, inc(), { action: "UNLOCK_TYPE" }).ok, true);
});

test("a different employee cannot change an incident they did not raise (the open hole of the old route)", () => {
  const r = canUpdateIncident(other, inc(), { status: "Closed", comment: "x" });
  assert.equal(r.ok, false); assert.equal(r.status, 404);
});

test("the person who raised it may comment, close, and re-open an ended incident; nobody accepts-and-closes a Resolved one", () => {
  assert.equal(canUpdateIncident(raiser, inc(), { comment: "still slow" }).ok, true);
  assert.equal(canUpdateIncident(raiser, inc(), { action: "close", status: "Closed", comment: "x", closingReason: "fixed itself" }).ok, true);
  assert.equal(canUpdateIncident(raiser, inc({ status: "Resolved" }), { action: "accept_close", status: "Closed", comment: "x", rating: 4 }).ok, false);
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

test("the person who raised it can say it is solved (Resolved, with stars) only from Processed and only with that action", () => {
  const solved = { status: "Resolved", action: "user_resolve", rating: 4, comment: "it works now" };
  assert.equal(canUpdateIncident(raiser, inc({ status: "Processed" }), solved).ok, true);
  assert.equal(canUpdateIncident(raiser, inc({ status: "New" }), solved).ok, false);
  assert.equal(canUpdateIncident(raiser, inc({ status: "Pending Telecom Action" }), solved).ok, false);
  assert.equal(canUpdateIncident(raiser, inc({ status: "Processed" }), { ...solved, action: undefined }).ok, false, "no bare status change to Resolved");
  assert.equal(canUpdateIncident(raiser, inc({ status: "Processed" }), { action: "not_resolved", comment: "does not work" }).ok, true);
});

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();

test("a New incident cannot be closed by its requestor", () => {
  assert.equal(canUpdateIncident(raiser, inc({ status: "New" }), { status: "Closed", comment: "x" }).ok, false);
});

test("the requestor can re-open an ended incident (Closed or Resolved) for 15 days after it ended, then not; nobody else can", () => {
  const closed = (days) => inc({ status: "Closed", auditTrail: [{ action: "Resolved", timestamp: ago(days + 2) }, { action: "Closed", timestamp: ago(days) }] });
  const resolved = (days) => inc({ status: "Resolved", auditTrail: [{ action: "Resolved", timestamp: ago(days) }] });
  const reopen = { status: "Processed", comment: "still not working" };
  for (const make of [closed, resolved]) {
    assert.equal(canUpdateIncident(raiser, make(3), reopen).ok, true);
    assert.equal(canUpdateIncident(raiser, make(14), reopen).ok, true);
    assert.equal(canUpdateIncident(raiser, make(16), reopen).ok, false);
    assert.match(canUpdateIncident(raiser, make(16), reopen).message, /15 days/);
    assert.equal(canUpdateIncident(raiser, make(3), { ...reopen, newType: "X" }).ok, false, "only words and the status");
    assert.equal(canUpdateIncident(raiser, make(3), { comment: "one more word" }).ok, false, "an ended incident takes no comments");
    assert.equal(canUpdateIncident(admin, make(3), reopen).ok, false, "an admin cannot re-open it for the person");
    assert.equal(canUpdateIncident(admin, make(3), { comment: "late note" }).ok, false);
    assert.equal(canUpdateIncident(other, make(3), reopen).ok, false);
  }
});

test("Resolved and Closed are two endings: nobody closes a Resolved incident; an admin closes a Processed one directly, never a New or referred one", () => {
  const resolved = inc({ status: "Resolved", auditTrail: [{ action: "Resolved", timestamp: ago(30) }] });
  const close = { status: "Closed", closingReason: "Duplicate Incident", comment: "closed" };
  assert.equal(canUpdateIncident(raiser, resolved, { status: "Closed", comment: "thanks", rating: 5 }).ok, false);
  assert.equal(canUpdateIncident(admin, resolved, close).ok, false);
  assert.equal(canUpdateIncident(sysAdmin, resolved, close).ok, false);
  assert.equal(canUpdateIncident(admin, inc({ status: "Processed" }), close).ok, true);
  for (const status of ["New", "Pending Telecom Action", "Pending ETL Action"]) assert.equal(canUpdateIncident(admin, inc({ status }), close).ok, false, status);
  for (const who of [telecom, etl, netAmc, bioAmc]) assert.equal(canUpdateIncident(who, network("Processed", "Telecom"), { status: "Closed", comment: "x" }).ok, false);
});

test("a requestor can re-open from Resolved or Closed (15 days), not from New or Pending Telecom/ETL", () => {
  for (const status of ["New", "Pending Telecom Action", "Pending ETL Action"]) {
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
