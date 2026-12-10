// lib/on-behalf.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/on-behalf.test.ts
// Incidents raised on somebody's behalf (lib/on-behalf.ts): the affected person is an owner of the incident, and each side is told the truth about who raised it for whom. The people are invented.
import test from "node:test";
import assert from "node:assert/strict";
import { affectedTicketOf, isAffectedPerson, isOwnerOf, isRaiserOf, onBehalfView, affectedLabel } from "./on-behalf";
import { canViewIncident, canUpdateIncident } from "./incident-access";

const admin = { role: "admin", ticketNo: "100001", name: "Asha Admin" };
const affected = { role: "standard", ticketNo: "200002", name: "Ravi Affected" };
const stranger = { role: "standard", ticketNo: "200003", name: "Sita Stranger" };

const behalf = (over = {}) => ({
  id: "I1", status: "Processed", assignedTeam: "C&IT", incidentType: { name: "INTERNET" },
  requestor: { ticketNo: "100001", name: "Asha Admin", department: { name: "C&IT" } },
  affectedUser: { ticketNo: "200002", name: "Ravi Affected" },
  affectedTicketNo: "200002",
  ...over,
});
const plain = () => ({ id: "I2", status: "Processed", incidentType: { name: "INTERNET" }, requestor: { ticketNo: "200002", name: "Ravi Affected" } });

test("the affected person is found by the record, or by the ticket alone when they have no record yet", () => {
  assert.equal(affectedTicketOf(behalf()), "200002");
  assert.equal(affectedTicketOf(behalf({ affectedUser: null })), "200002");
  assert.equal(affectedTicketOf(behalf({ affectedUser: null, affectedTicketNo: null })), null);
});

test("an ordinary incident has no affected person, and nobody is 'affected' by their own", () => {
  assert.equal(affectedTicketOf(plain()), null);
  assert.equal(affectedTicketOf({ ...plain(), affectedTicketNo: "200002" }), null, "the same person as the requestor is not a second person");
  assert.equal(onBehalfView(affected, plain()), null);
});

test("owner = raised it, or raised for them; a stranger and a person with no ticket are neither", () => {
  assert.equal(isOwnerOf(admin, behalf()), true);
  assert.equal(isOwnerOf(affected, behalf()), true);
  assert.equal(isAffectedPerson(affected, behalf()), true);
  assert.equal(isRaiserOf(affected, behalf()), false);
  assert.equal(isOwnerOf(stranger, behalf()), false);
  assert.equal(isOwnerOf({ ticketNo: "" }, behalf({ affectedUser: null, affectedTicketNo: null, requestor: { ticketNo: "" } })), false);
  assert.equal(isAffectedPerson(null, behalf()), false);
});

test("each side is told who raised it for whom", () => {
  assert.deepEqual(onBehalfView(affected, behalf()), { kind: "for-you", by: { name: "Asha Admin", ticketNo: "100001", department: "C&IT" } });
  assert.deepEqual(onBehalfView(admin, behalf()), { kind: "by-you", forWhom: { name: "Ravi Affected", ticketNo: "200002" } });
  const other = onBehalfView({ ticketNo: "100009" }, behalf());
  assert.equal(other?.kind, "other");
  assert.equal(affectedLabel({ name: null, ticketNo: "200002" }), "ticket 200002");
});

test("the affected person sees the incident and may answer it like its requestor; a stranger still gets 404", () => {
  assert.equal(canViewIncident(affected, behalf()).ok, true);
  assert.equal(canUpdateIncident(affected, behalf(), { comment: "thanks" }).ok, true);
  assert.equal(canUpdateIncident(affected, behalf(), { status: "Closed" }).ok, true);
  assert.equal(canUpdateIncident(affected, behalf(), { newPriority: "High" }).ok, false, "never the priority");
  const r = canViewIncident(stranger, behalf());
  assert.equal(r.ok, false); assert.equal(r.status, 404);
});
