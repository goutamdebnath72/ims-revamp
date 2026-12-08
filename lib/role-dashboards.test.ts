// lib/role-dashboards.test.ts
// The four team dashboards as data (lib/role-dashboards.ts). The expectations are what the four old screens counted.
import test from "node:test";
import assert from "node:assert/strict";
import { ROLE_DASHBOARDS, buildRoleDashboard, incidentsFor, roleDashboardKey } from "./role-dashboards";

const inc = (status: string, priority = "Low", type = "NETWORK") => ({ status, priority, incidentType: { name: type } });

test("each team role gets its own dashboard, every other role none", () => {
  assert.equal(roleDashboardKey("telecom_user"), "telecom");
  assert.equal(roleDashboardKey("etl"), "etl");
  assert.equal(roleDashboardKey("network_amc"), "network");
  assert.equal(roleDashboardKey("biometric_amc"), "biometric");
  for (const r of ["admin", "sys_admin", "standard", undefined, ""]) assert.equal(roleDashboardKey(r), null);
});

test("Telecom: Pending / Resolved / Closed, and the ring counts the pending ones by priority", () => {
  const s = ROLE_DASHBOARDS.telecom;
  const list = [inc("Pending Telecom Action", "High"), inc("Pending Telecom Action", "High"), inc("Pending Telecom Action", "Low"), inc("Resolved", "High"), inc("Closed"), inc("Processed", "High")];
  const r = buildRoleDashboard(s, incidentsFor(s, list));
  assert.deepEqual(r.cards.map((c) => [c.title, c.value, c.filterStatus]), [["Pending Action", 3, "Pending Telecom Action"], ["Resolved Incidents", 1, "Resolved"], ["Closed", 1, "Closed"]]);
  assert.deepEqual(r.bars, [{ name: "Pending", count: 3 }, { name: "Resolved", count: 1 }, { name: "Closed", count: 1 }]);
  assert.deepEqual(r.ring, [{ name: "High", value: 2 }, { name: "Low", value: 1 }], "empty priorities are left out, High first");
});

test("ETL counts Pending ETL Action", () => {
  const s = ROLE_DASHBOARDS.etl;
  const r = buildRoleDashboard(s, [inc("Pending ETL Action", "Medium"), inc("Pending Telecom Action")]);
  assert.equal(r.cards[0].value, 1);
  assert.deepEqual(r.ring, [{ name: "Medium", value: 1 }]);
});

test("Network AMC: four cards; the ring counts Processed and Pending Telecom together", () => {
  const s = ROLE_DASHBOARDS.network;
  const r = buildRoleDashboard(s, [inc("Processed", "High"), inc("Pending Telecom Action", "High"), inc("Resolved", "High")]);
  assert.deepEqual(r.bars.map((b) => b.name), ["Processed", "Pending", "Resolved", "Closed"]);
  assert.deepEqual(r.cards.map((c) => c.value), [1, 1, 1, 0]);
  assert.deepEqual(r.ring, [{ name: "High", value: 2 }]);
});

test("Biometric AMC looks at BIOMETRIC incidents only, and the ring counts Processed", () => {
  const s = ROLE_DASHBOARDS.biometric;
  const list = [inc("Processed", "High", "BIOMETRIC"), inc("Processed", "High", "NETWORK"), inc("Resolved", "Low", "BIOMETRIC")];
  const scoped = incidentsFor(s, list);
  assert.equal(scoped.length, 2);
  const r = buildRoleDashboard(s, scoped);
  assert.deepEqual(r.cards.map((c) => c.value), [1, 1, 0]);
  assert.deepEqual(r.ring, [{ name: "High", value: 1 }]);
  assert.equal(incidentsFor(ROLE_DASHBOARDS.telecom, list).length, 3, "the other teams are not narrowed by type");
});

test("no incidents yet: zero cards, no ring, and nothing breaks", () => {
  for (const s of Object.values(ROLE_DASHBOARDS)) {
    const r = buildRoleDashboard(s, incidentsFor(s, undefined));
    assert.ok(r.cards.every((c) => c.value === 0));
    assert.deepEqual(r.ring, []);
  }
});
