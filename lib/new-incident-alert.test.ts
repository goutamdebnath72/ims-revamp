// lib/new-incident-alert.ts: who is alerted about which new incident.
import test from "node:test";
import assert from "node:assert/strict";
import { nextAlerts, hearsIncident, alertCategory } from "./new-incident-alert";
import type { IncidentDTO } from "./types";

const inc = (id: string, type: string, o: Partial<IncidentDTO> = {}): IncidentDTO =>
  ({ id, status: "New", reportedOn: "2026-12-11T10:00:00Z", requestorId: "u-other", incidentType: { id: "t", name: type }, requestor: { ticketNo: "111111" }, ...o }) as unknown as IncidentDTO;

const admin = { id: "u-admin", ticketNo: "400001", role: "admin" };
const sys = { id: "u-sys", ticketNo: "400002", role: "sys_admin" };

test("an admin hears general incidents, a super-admin system incidents, nobody else hears any", () => {
  assert.equal(hearsIncident("admin", inc("1", "PC & PERIPHERALS")), true);
  assert.equal(hearsIncident("admin", inc("1", "SAP FUNCTIONAL - FI")), false);
  assert.equal(hearsIncident("sys_admin", inc("1", "SAP FUNCTIONAL - FI")), true);
  assert.equal(hearsIncident("sys_admin", inc("1", "PC & PERIPHERALS")), false);
  for (const r of ["standard", "telecom_user", "etl", "network_amc", "biometric_amc", undefined]) assert.equal(hearsIncident(r, inc("1", "PC & PERIPHERALS")), false, String(r));
});

test("the first answer is a baseline: it rings for nothing, later answers ring for what is new", () => {
  const first = nextAlerts(null, [inc("1", "NETWORK")], admin);
  assert.deepEqual(first.announce, []);
  const second = nextAlerts(first.seen, [inc("1", "NETWORK"), inc("2", "NETWORK")], admin);
  assert.deepEqual(second.announce.map((i) => i.id), ["2"]);
  const third = nextAlerts(second.seen, [inc("1", "NETWORK"), inc("2", "NETWORK")], admin);
  assert.deepEqual(third.announce, []);
});

test("an incident already picked up (not New any more) is not announced, and is not announced later either", () => {
  const base = nextAlerts(null, [], admin);
  const step = nextAlerts(base.seen, [inc("5", "NETWORK", { status: "Processed" })], admin);
  assert.deepEqual(step.announce, []);
  assert.equal(nextAlerts(step.seen, [inc("5", "NETWORK")], admin).announce.length, 0);
});

test("a person is not alerted about an incident they raised themselves", () => {
  const base = nextAlerts(null, [], admin);
  assert.deepEqual(nextAlerts(base.seen, [inc("7", "NETWORK", { requestorId: "u-admin" })], admin).announce, []);
  assert.deepEqual(nextAlerts(base.seen, [inc("8", "NETWORK", { requestor: { ticketNo: "400001" } as never })], admin).announce, []);
});

test("several at once come oldest first; the other kind is skipped but remembered", () => {
  const base = nextAlerts(null, [], sys);
  const step = nextAlerts(base.seen, [inc("b", "SAP FUNCTIONAL", { reportedOn: "2026-12-11T10:05:00Z" }), inc("a", "SAP FUNCTIONAL", { reportedOn: "2026-12-11T10:01:00Z" }), inc("g", "NETWORK")], sys);
  assert.deepEqual(step.announce.map((i) => i.id), ["a", "b"]);
  assert.ok(step.seen.has("g"));
});

test("the super-admin's alert asks for all incidents (referred general ones too), an admin's for general", () => {
  assert.equal(alertCategory("sys_admin"), "all");
  assert.equal(alertCategory("admin"), "general");
});

test("a general incident an admin refers to the SP Admin rings the super-admin once, and never the admin", () => {
  const base = nextAlerts(null, [], sys);
  // it was seen (and did not ring: general) when it was New; then the admin refers it
  const seenNew = nextAlerts(base.seen, [inc("r", "NETWORK")], sys);
  assert.deepEqual(seenNew.announce, []);
  const referred = inc("r", "NETWORK", { status: "Processed", assignedTeam: "SP Admin" } as Partial<IncidentDTO>);
  const rang = nextAlerts(seenNew.seen, [referred], sys);
  assert.deepEqual(rang.announce.map((i) => i.id), ["r"]);
  assert.deepEqual(nextAlerts(rang.seen, [referred], sys).announce, []);
  // a referred incident that is already answered is not announced; an admin never hears a referral
  assert.deepEqual(nextAlerts(seenNew.seen, [{ ...referred, status: "Resolved" } as IncidentDTO], sys).announce, []);
  const adminBase = nextAlerts(null, [], admin);
  assert.deepEqual(nextAlerts(adminBase.seen, [referred], admin).announce, []);
});
