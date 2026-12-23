// lib/incident-flow.test.mjs
// Run: npm test   (needs lib/test-alias.mjs for the "@/" alias; no database, no server)
// Pins the business rules of an incident by running the real TypeORM repository (lib/incident-repo-typeorm.ts)
// against a fake DataSource/QueryBuilder in memory: status flow, type and priority locks, original choice,
// audit lines, and which incidents each role's list asks for.

import test from "node:test";
import assert from "node:assert/strict";
import { createEntities } from "./db/entities.ts";
import { createIncidentRepository } from "./incident-repo-typeorm.ts";
import { normalizeUpdateBody } from "./incident-flow.ts";

const types = {
  NETWORK: { id: "t-net", name: "NETWORK" },
  INTERNET: { id: "t-int", name: "INTERNET" },
  "SAP FUNCTIONAL": { id: "t-sap", name: "SAP FUNCTIONAL" },
};

const entities = createEntities("ims_test");
let store, calls, qbCalls;

const reset = (over = {}) => {
  calls = [];
  qbCalls = [];
  store = {
    incident: {
      id: "I1",
      status: "Processed",
      priority: "Medium",
      isTypeLocked: false,
      isPriorityLocked: false,
      originalType: "NETWORK",
      originalPriority: "Medium",
      incidentTypeId: "t-net",
      incidentType: types.NETWORK,
      assignedTeam: "C&IT",
      telecomTasks: [],
      auditTrail: [],
      ...over,
    },
    audit: [],
  };
};

const makeQb = () => {
  const qb = {};
  for (const m of ["innerJoin", "leftJoin", "leftJoinAndSelect", "where", "andWhere", "select", "orderBy", "setLock"]) {
    qb[m] = (...args) => {
      if (m === "andWhere") qbCalls.push({ sql: String(args[0]), params: args[1] ?? {} });
      return qb;
    };
  }
  qb.subQuery = () => qb;
  qb.from = () => qb;
  qb.getQuery = () => "(sub)";
  qb.getMany = async () => [];
  qb.getOne = async () => (store.incident ? { ...store.incident, auditTrail: store.audit } : null);
  qb.getCount = async () => {
    const pattern = String(qbCalls.at(-1)?.params?.pattern ?? "").replaceAll("%", "");
    return store.audit.filter((a) => String(a.comment).includes(pattern)).length;
  };
  return qb;
};

const manager = {
  getRepository(schema) {
    const name = schema?.options?.name;
    return {
      createQueryBuilder: () => makeQb(),
      find: async () => (name === "IncidentType" ? Object.values(types) : []),
      findOne: async ({ where }) => {
        if (name === "IncidentType") return types[where?.name] ?? null;
        if (name === "Incident") return store.incident ? { ...store.incident, auditTrail: store.audit } : null;
        return null;
      },
      create: (data) => data,
      save: async (data) => {
        if (name === "Incident") calls.push({ op: "incident.create", data });
        if (name === "AuditEntry") {
          calls.push({ op: "audit.create", data });
          store.audit.push(data);
        }
        return data;
      },
      update: async (_criteria, data) => {
        if (name === "Incident") {
          calls.push({ op: "incident.update", data });
          if (store.incident) Object.assign(store.incident, data);
        }
      },
    };
  },
};

const fakeDb = {
  schema: "ims_test",
  entities,
  dataSource: {
    ...manager,
    transaction: async (fn) => fn(manager),
  },
};

const repo = createIncidentRepository({
  getDb: async () => fakeDb,
  getDirectory: () => ({ findEmployee: async () => null, listDepartments: async () => [] }),
});

const admin = { id: "u-adm", name: "Admin One", role: "admin", ticketNo: "100001" };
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
  await repo.createIncident({ id: "I9", reportedOn: new Date(), shiftDate: new Date(), jobTitle: "j", description: "d", priority: "High", incidentType: "INTERNET", location: "L", ipAddress: "1.2.3.4" }, { id: "u1", name: "U1", role: "standard", ticketNo: "200001" });
  const d = last("incident.create");
  assert.equal(d.status, "New"); assert.equal(d.originalType, "INTERNET"); assert.equal(d.originalPriority, "High"); assert.equal(d.incidentTypeId, "t-int"); assert.equal(d.requestorId, "u1");
  await assert.rejects(() => repo.createIncident({ id: "I8", reportedOn: new Date(), shiftDate: new Date(), jobTitle: "j", description: "d", priority: "Low", incidentType: "NO SUCH TYPE" }, { id: "u1", name: "U1", role: "standard", ticketNo: "200001" }), /not found/);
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
  store.audit.push({ comment: 'Incident Type changed to "NETWORK".' });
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
  await repo.updateIncident("I1", { status: "Processed", rating: null, comment: "not solved" }, { id: "u2", name: "Raiser", role: "standard", ticketNo: "200001" });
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
  reset();
  store.incident = null;
  await assert.rejects(() => repo.updateIncident("NOPE", { comment: "x" }, admin), /not found/);
});

// ---- what each role's list asks the database for ------------------------------------------------------------------------------------------------------
async function clausesFor(user, filters = {}) {
  reset();
  await repo.getAllIncidents(filters, user);
  return qbCalls;
}

const findClause = (clauses, substr) => clauses.find((c) => c.sql.includes(substr));

test("a standard employee's list is limited to the incidents they raised", async () => {
  const cs = await clausesFor({ role: "standard", ticketNo: "200001" });
  assert.equal(findClause(cs, "requestor.ticketNo")?.params.ticketNo, "200001");
});

test("an admin's list is always the general category (never the system types); a sys admin may ask for either", async () => {
  const a = await clausesFor({ role: "admin", ticketNo: "1" }, { category: "system" });
  assert.ok(findClause(a, "NOT IN (:...systemTypeNames)")?.params.systemTypeNames.includes("SAP FUNCTIONAL"));
  const s = await clausesFor({ role: "sys_admin", ticketNo: "2" }, { category: "system" });
  assert.ok(findClause(s, "incidentType.name IN (:...systemTypeNames)")?.params.systemTypeNames.includes("SAP FUNCTIONAL"));
});

test("Telecom sees only NETWORK incidents of its team that are pending, resolved or closed", async () => {
  const cs = await clausesFor({ role: "telecom_user", ticketNo: "3" });
  assert.equal(findClause(cs, "roleTypeName")?.params.roleTypeName, "NETWORK");
  assert.equal(findClause(cs, "assignedTeam")?.params.assignedTeam, "Telecom");
  assert.deepEqual(findClause(cs, "lowerStatuses")?.params.lowerStatuses, ["pending telecom action", "resolved", "closed"]);
});

test("ETL sees only PC & PERIPHERALS incidents that are pending ETL, resolved or closed", async () => {
  const cs = await clausesFor({ role: "etl", ticketNo: "4" });
  assert.equal(findClause(cs, "roleTypeName")?.params.roleTypeName, "PC & PERIPHERALS");
  assert.deepEqual(findClause(cs, "lowerStatuses")?.params.lowerStatuses, ["pending etl action", "resolved", "closed"]);
});

test("the network vendor never sees New incidents; the biometric vendor sees only BAMS ones that were processed or finished", async () => {
  const n = await clausesFor({ role: "network_amc", ticketNo: "network.amc" });
  assert.equal(findClause(n, "roleTypeName")?.params.roleTypeName, "NETWORK");
  assert.equal(findClause(n, "lowerStatuses")?.params.lowerStatuses.includes("new"), false);
  const b = await clausesFor({ role: "biometric_amc", ticketNo: "biometric.amc" }, { status: "any" });
  assert.deepEqual(findClause(b, "roleTypeNames")?.params.roleTypeNames, ["bams", "biometric"]);
  assert.equal(findClause(b, "lowerStatuses")?.params.lowerStatuses.includes("new"), false);
});

test("a status asked for in the address cannot widen what a role may see (the vendors, Telecom and ETL)", async () => {
  const statusesFor = async (user, status) => {
    const cs = await clausesFor(user, { status });
    return findClause(cs, "lowerStatuses")?.params.lowerStatuses ?? [];
  };
  assert.equal((await statusesFor({ role: "network_amc", ticketNo: "n" }, "New")).includes("new"), false);
  assert.equal((await statusesFor({ role: "network_amc", ticketNo: "n" }, "new,Pending ETL Action")).includes("new"), false);
  assert.equal((await statusesFor({ role: "biometric_amc", ticketNo: "b" }, "Pending ETL Action")).includes("pending etl action"), false);
  assert.equal((await statusesFor({ role: "telecom_user", ticketNo: "t" }, "Processed")).includes("processed"), false);
  assert.equal((await statusesFor({ role: "etl", ticketNo: "e" }, "New")).includes("new"), false);
  assert.equal((await statusesFor({ role: "network_amc", ticketNo: "n" }, "Resolved")).includes("resolved"), true);
  assert.equal((await statusesFor({ role: "etl", ticketNo: "e" }, "Closed")).includes("closed"), true);
});

test("'open' means New, Processed and the two pending states for staff, and only Processed and Pending Telecom for a vendor", async () => {
  const staff = await clausesFor({ role: "sys_admin", ticketNo: "2" }, { status: "open" });
  assert.deepEqual(findClause(staff, "lowerStatuses")?.params.lowerStatuses, ["new", "processed", "pending telecom action", "pending etl action"]);
  const vendor = await clausesFor({ role: "network_amc", ticketNo: "network.amc" }, { status: "open" });
  assert.deepEqual(findClause(vendor, "lowerStatuses")?.params.lowerStatuses, ["processed", "pending telecom action"]);
});
