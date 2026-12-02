// lib/incident-flow.test.mjs
// Run: npm test   (needs lib/test-alias.mjs for the "@/" alias; no database, no server)
// Pins the business rules of an incident as they are TODAY, by running the real functions of lib/incident-repo-prisma.js against a fake database object (globalThis.prisma, which lib/prisma.js uses when it is set):
// the status flow, the type and priority locks, the first choice that is kept, the audit lines, and which incidents each role's list asks for. A change that alters one of these must change its test on purpose.
import test from "node:test";
import assert from "node:assert/strict";

process.env.DATABASE_URL ??= "postgresql://nobody:nothing@localhost:1/none";

// ---- the fake database: a few incidents in memory, every call written down --------------------------------------------------------------------------------
const types = { NETWORK: { id: "t-net", name: "NETWORK" }, INTERNET: { id: "t-int", name: "INTERNET" }, "SAP FUNCTIONAL": { id: "t-sap", name: "SAP FUNCTIONAL" } };
let store, calls;
const reset = (over = {}) => {
  calls = [];
  store = {
    incident: {
      id: "I1", status: "Processed", priority: "Medium", isTypeLocked: false, isPriorityLocked: false, originalType: "NETWORK", originalPriority: "Medium",
      incidentType: types.NETWORK, assignedTeam: "C&IT", telecomTasks: [], auditTrail: [], ...over,
    },
    audit: [],
  };
};
const sameIncident = () => ({ ...store.incident, auditTrail: store.audit });
const tx = {
  incident: {
    findUnique: async () => sameIncident(),
    update: async ({ data }) => { calls.push({ op: "incident.update", data }); Object.assign(store.incident, data); return sameIncident(); },
    findMany: async (args) => { calls.push({ op: "incident.findMany", args }); return []; },
    create: async ({ data }) => { calls.push({ op: "incident.create", data }); return data; },
  },
  incidentType: {
    findUnique: async ({ where }) => types[where.name] ?? null,
    findMany: async () => Object.values(types),
  },
  auditEntry: {
    create: async ({ data }) => { calls.push({ op: "audit.create", data }); store.audit.push(data); return data; },
    count: async ({ where }) => store.audit.filter((a) => a.comment.includes(where.comment.contains)).length,
  },
};
globalThis.prisma = { ...tx, $transaction: async (fn) => fn(tx), $queryRaw: async () => [] };

const repo = await import("./incident-repo-prisma.js");
const { normalizeUpdateBody } = await import("./incident-flow.js");
const admin = { name: "Admin One", role: "admin", ticketNo: "100001" };
const last = (op) => calls.filter((c) => c.op === op).at(-1)?.data;

// ---- the normalisation the route applies first ---------------------------------------------------------------------------------------------------------
test("a referral to Telecom hands the incident to Telecom, sets Pending Telecom Action and a default comment", () => {
  const r = normalizeUpdateBody("Processed", { telecomTasks: ["check the port"] });
  assert.equal(r.assignedTeam, "Telecom"); assert.equal(r.status, "Pending Telecom Action"); assert.equal(r.comment, "Referred to Telecom.");
  assert.equal(normalizeUpdateBody("Processed", { telecomTasks: ["x"], comment: "mine" }).comment, "mine");
});

test("the first action on a New incident makes it Processed; an action on any other status leaves the status alone", () => {
  assert.equal(normalizeUpdateBody("New", { comment: "looking" }).status, "Processed");
  assert.equal(normalizeUpdateBody("Processed", { comment: "x" }).status, undefined);
  assert.equal(normalizeUpdateBody("Resolved", { status: "Closed" }).status, "Closed");
});

test("an empty list of telecom tasks is not a referral", () => {
  assert.equal(normalizeUpdateBody("Processed", { telecomTasks: [], comment: "x" }).assignedTeam, undefined);
});

// ---- raising an incident -------------------------------------------------------------------------------------------------------------------------------
test("a raised incident starts as New and keeps the type and priority the person chose; an unknown type is refused", async () => {
  reset();
  await repo.createIncident({ id: "I9", reportedOn: new Date(), shiftDate: new Date(), jobTitle: "j", description: "d", priority: "High", incidentType: "INTERNET", location: "L", ipAddress: "1.2.3.4" }, { id: "u1" });
  const d = last("incident.create");
  assert.equal(d.status, "New"); assert.equal(d.originalType, "INTERNET"); assert.equal(d.originalPriority, "High"); assert.equal(d.incidentTypeId, "t-int"); assert.equal(d.requestorId, "u1");
  await assert.rejects(() => repo.createIncident({ id: "I8", incidentType: "NO SUCH TYPE" }, { id: "u1" }), /not found/);
});

// ---- updating an incident ------------------------------------------------------------------------------------------------------------------------------
test("a plain comment writes one audit line 'Action Taken' and changes nothing on the incident", async () => {
  reset();
  await repo.updateIncident("I1", { comment: "asked for the IP" }, admin);
  assert.equal(calls.some((c) => c.op === "incident.update"), false);
  assert.deepEqual([last("audit.create").action, last("audit.create").comment, last("audit.create").author], ["Action Taken", "asked for the IP", "Admin One"]);
});

test("the first admin action on a New incident (status Processed) changes the status", async () => {
  reset({ status: "New" });
  await repo.updateIncident("I1", { status: "Processed", comment: "taken up" }, admin);
  assert.equal(last("incident.update").status, "Processed");
});

test("changing the type: it is changed and locked, the first choice is kept, the audit line names the old and the new type", async () => {
  reset({ originalType: null });
  await repo.updateIncident("I1", { newType: "INTERNET", comment: "it is the proxy" }, admin);
  const u = last("incident.update");
  assert.equal(u.incidentTypeId, "t-int"); assert.equal(u.isTypeLocked, true); assert.equal(u.originalType, "NETWORK");
  const a = last("audit.create");
  assert.equal(a.action, "Incident Type Changed"); assert.equal(a.comment, 'Incident Type changed from "NETWORK" to "INTERNET".\n---\nit is the proxy');
});

test("the first choice already kept is never overwritten by a later change", async () => {
  reset({ originalType: "SAP FUNCTIONAL", isTypeLocked: false });
  await repo.updateIncident("I1", { newType: "INTERNET" }, admin);
  assert.equal("originalType" in last("incident.update"), false);
});

test("a type already corrected before the first choice was kept stays unknown: nothing is invented", async () => {
  reset({ originalType: null, isTypeLocked: false });
  store.audit.push({ comment: 'Incident Type changed to "NETWORK".' }); // the old wording, from before the columns existed
  await repo.updateIncident("I1", { newType: "INTERNET" }, admin);
  assert.equal("originalType" in last("incident.update"), false);
});

test("while the type is locked a second change does nothing; unlocking opens it again", async () => {
  reset({ isTypeLocked: true });
  await repo.updateIncident("I1", { newType: "INTERNET", comment: "x" }, admin);
  assert.equal(calls.some((c) => c.op === "incident.update"), false);
  assert.equal(last("audit.create").action, "Action Taken");
  await repo.updateIncident("I1", { action: "UNLOCK_TYPE" }, admin);
  assert.equal(last("incident.update").isTypeLocked, false); assert.equal(last("audit.create").action, "Type Unlocked");
  await repo.updateIncident("I1", { newType: "INTERNET", comment: "y" }, admin);
  assert.equal(last("incident.update").incidentTypeId, "t-int");
});

test("a type that does not exist is ignored (the incident keeps its type)", async () => {
  reset();
  await repo.updateIncident("I1", { newType: "NO SUCH", comment: "x" }, admin);
  assert.equal(calls.some((c) => c.op === "incident.update"), false);
});

test("changing the priority: changed and locked, the first choice kept, 'Priority Changed'; type and priority together are 'Details Updated'", async () => {
  reset({ originalPriority: null });
  await repo.updateIncident("I1", { newPriority: "High" }, admin);
  const u = last("incident.update");
  assert.equal(u.priority, "High"); assert.equal(u.isPriorityLocked, true); assert.equal(u.originalPriority, "Medium");
  assert.equal(last("audit.create").action, "Priority Changed"); assert.equal(last("audit.create").comment, 'Priority changed from "Medium" to "High".');
  reset();
  await repo.updateIncident("I1", { newType: "INTERNET", newPriority: "Low" }, admin);
  assert.equal(last("audit.create").action, "Details Updated");
});

test("the same type or priority as now is not a change", async () => {
  reset();
  await repo.updateIncident("I1", { newType: "NETWORK", newPriority: "Medium", comment: "x" }, admin);
  assert.equal(calls.some((c) => c.op === "incident.update"), false);
});

test("resolving and closing set the status and name the audit line; a rating is stored", async () => {
  reset();
  await repo.updateIncident("I1", { status: "Resolved", rating: 4, comment: "fixed" }, admin);
  assert.equal(last("incident.update").status, "Resolved"); assert.equal(last("incident.update").rating, 4);
  assert.equal(last("audit.create").action, "Resolved"); assert.equal(last("audit.create").rating, 4);
  await repo.updateIncident("I1", { status: "Closed", rating: 5 }, admin);
  assert.equal(last("audit.create").action, "Closed");
});

test("re-opening (Resolved to Processed) unlocks the type and the priority", async () => {
  reset({ status: "Resolved", isTypeLocked: true, isPriorityLocked: true });
  await repo.updateIncident("I1", { status: "Processed", rating: null, comment: "not solved" }, { name: "Raiser", role: "standard" });
  const u = last("incident.update");
  assert.equal(u.status, "Processed"); assert.equal(u.isTypeLocked, false); assert.equal(u.isPriorityLocked, false); assert.equal(u.rating, null);
});

test("a referral stores the team and the tasks", async () => {
  reset();
  await repo.updateIncident("I1", { status: "Pending Telecom Action", assignedTeam: "Telecom", telecomTasks: ["check the port"], comment: "Referred" }, admin);
  const u = last("incident.update");
  assert.equal(u.assignedTeam, "Telecom"); assert.deepEqual(u.telecomTasks, ["check the port"]); assert.equal(u.status, "Pending Telecom Action");
});

test("an update of an incident that does not exist is an error", async () => {
  reset(); store.incident = null;
  tx.incident.findUnique = async () => null;
  globalThis.prisma.incident.findUnique = async () => null;
  await assert.rejects(() => repo.updateIncident("NOPE", { comment: "x" }, admin), /not found/);
  tx.incident.findUnique = async () => sameIncident();
  globalThis.prisma.incident.findUnique = tx.incident.findUnique;
});

// ---- what each role's list asks the database for ------------------------------------------------------------------------------------------------------
async function whereFor(user, filters = {}) {
  reset();
  await repo.getAllIncidents(filters, user);
  return calls.find((c) => c.op === "incident.findMany").args.where;
}

test("a standard employee's list is limited to the incidents they raised", async () => {
  assert.deepEqual((await whereFor({ role: "standard", ticketNo: "200001" })).requestor, { ticketNo: "200001" });
});

test("an admin's list is always the general category (never the system types); a sys admin may ask for either", async () => {
  const a = await whereFor({ role: "admin", ticketNo: "1" }, { category: "system" });
  assert.ok(a.incidentType.name.notIn.includes("SAP FUNCTIONAL"));
  const s = await whereFor({ role: "sys_admin", ticketNo: "2" }, { category: "system" });
  assert.ok(s.incidentType.name.in.includes("SAP FUNCTIONAL"));
});

test("Telecom sees only NETWORK incidents of its team that are pending, resolved or closed", async () => {
  const w = await whereFor({ role: "telecom_user", ticketNo: "3" });
  assert.equal(w.incidentType.name.equals, "NETWORK"); assert.equal(w.assignedTeam.equals, "Telecom");
  assert.deepEqual(w.status.in, ["Pending Telecom Action", "Resolved", "Closed"]);
});

test("ETL sees only PC & PERIPHERALS incidents that are pending ETL, resolved or closed", async () => {
  const w = await whereFor({ role: "etl", ticketNo: "4" });
  assert.equal(w.incidentType.name.equals, "PC & PERIPHERALS"); assert.deepEqual(w.status.in, ["Pending ETL Action", "Resolved", "Closed"]);
});

test("the network vendor never sees New incidents; the biometric vendor sees only Biometric ones that were processed or finished", async () => {
  const n = await whereFor({ role: "network_amc", ticketNo: "network.amc" });
  assert.equal(n.incidentType.name.equals, "NETWORK"); assert.equal(n.status.in.includes("New"), false);
  const b = await whereFor({ role: "biometric_amc", ticketNo: "biometric.amc" }, { status: "any" });
  assert.equal(b.incidentType.name.equals, "Biometric"); assert.equal(b.status.in.includes("New"), false);
});

test("a status asked for in the address cannot widen what a role may see (the vendors, Telecom and ETL)", async () => {
  const ask = async (user, status) => (await whereFor(user, { status })).status;
  const has = (st, name) => (st.in ?? [st.equals]).map((x) => String(x).toLowerCase()).includes(name.toLowerCase());
  assert.equal(has(await ask({ role: "network_amc", ticketNo: "n" }, "New"), "New"), false);
  assert.equal(has(await ask({ role: "network_amc", ticketNo: "n" }, "new,Pending ETL Action"), "New"), false);
  assert.equal(has(await ask({ role: "biometric_amc", ticketNo: "b" }, "Pending ETL Action"), "Pending ETL Action"), false);
  assert.equal(has(await ask({ role: "telecom_user", ticketNo: "t" }, "Processed"), "Processed"), false);
  assert.equal(has(await ask({ role: "etl", ticketNo: "e" }, "New"), "New"), false);
  // what a role may see can still be asked for
  assert.equal(has(await ask({ role: "network_amc", ticketNo: "n" }, "Resolved"), "Resolved"), true);
  assert.equal(has(await ask({ role: "etl", ticketNo: "e" }, "Closed"), "Closed"), true);
});

test("'open' means New, Processed and the two pending states for staff, and only Processed and Pending Telecom for a vendor", async () => {
  const staff = await whereFor({ role: "sys_admin", ticketNo: "2" }, { status: "open" });
  assert.deepEqual(staff.status.in, ["New", "Processed", "Pending Telecom Action", "Pending ETL Action"]);
  const vendor = await whereFor({ role: "network_amc", ticketNo: "network.amc" }, { status: "open" });
  assert.deepEqual(vendor.status.in, ["Processed", "Pending Telecom Action"]);
});
