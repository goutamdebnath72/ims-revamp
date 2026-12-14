// lib/incident-repo-typeorm.test.ts
//
// Unit tests for the TypeORM repository logic without requiring a live DB connection:
// verifies query building (Oracle-portable LOWER(), ?status narrowing, role filters),
// create/update transaction behavior, and original-choice preservation.

import test from "node:test";
import assert from "node:assert/strict";
import { createIncidentRepository } from "./incident-repo-typeorm";
import type { ManagedDataSource } from "./db";
import { createEntities } from "./db/entities";

function makeFakeRepoEnv() {
  const entities = createEntities("ims_test");
  const qbCalls: Array<{ method: string; args: unknown[] }> = [];
  const updates: Array<{ target: string; criteria: unknown; data: unknown }> = [];
  const saves: Array<{ target: string; entity: unknown }> = [];

  const types = [
    { id: "t-net", name: "NETWORK" },
    { id: "t-sap", name: "SAP FUNCTIONAL" },
    { id: "t-int", name: "INTRANET" },
  ];

  const makeQb = (targetName: string) => {
    const qb: Record<string, unknown> = {};
    for (const method of [
      "innerJoin",
      "leftJoin",
      "leftJoinAndSelect",
      "where",
      "andWhere",
      "select",
      "orderBy",
      "setLock",
    ]) {
      qb[method] = (...args: unknown[]) => {
        qbCalls.push({ method: `${targetName}.${method}`, args });
        return qb;
      };
    }
    qb.subQuery = () => qb;
    qb.from = () => qb;
    qb.getQuery = () => "(sub)";
    qb.getMany = async () =>
      targetName === "Incident"
        ? [{ id: "I1", shiftDate: new Date("2026-12-02T05:00:00Z"), reportedOn: new Date("2026-12-02T05:00:00Z") }]
        : [];
    qb.getOne = async () => ({
      id: "I1",
      status: "Processed",
      priority: "Medium",
      isTypeLocked: false,
      isPriorityLocked: false,
      originalType: "NETWORK",
      originalPriority: "Medium",
      incidentTypeId: "t-net",
      incidentType: { id: "t-net", name: "NETWORK" },
      assignedTeam: "C&IT",
      telecomTasks: [],
      etlTasks: [],
      auditTrail: [],
    });
    qb.getCount = async () => 0;
    return qb;
  };

  const makeRepo = (schema: { options?: { name?: string } }) => {
    const name = schema?.options?.name ?? "Unknown";
    return {
      createQueryBuilder: () => makeQb(name),
      find: async () => (name === "IncidentType" ? types : []),
      findOne: async (opts: { where?: { name?: string; id?: string } }) => {
        if (name === "IncidentType" && opts?.where?.name) {
          return types.find((t) => t.name === opts.where?.name) ?? null;
        }
        if (name === "Incident") {
          return {
            id: opts?.where?.id ?? "I1",
            status: "Processed",
            priority: "Medium",
            isTypeLocked: false,
            isPriorityLocked: false,
            originalType: "NETWORK",
            originalPriority: "Medium",
            incidentTypeId: "t-net",
            incidentType: { id: "t-net", name: "NETWORK" },
          };
        }
        return null;
      },
      create: (obj: unknown) => obj,
      save: async (obj: unknown) => {
        saves.push({ target: name, entity: obj });
        return obj;
      },
      update: async (criteria: unknown, data: unknown) => {
        updates.push({ target: name, criteria, data });
      },
    };
  };

  const manager = {
    getRepository: (schema: { options?: { name?: string } }) => makeRepo(schema),
  };

  const fakeDb = {
    schema: "ims_test",
    entities,
    dataSource: {
      ...manager,
      transaction: async <T>(fn: (m: typeof manager) => Promise<T>) => fn(manager),
    },
  } as unknown as ManagedDataSource;

  const repo = createIncidentRepository({
    getDb: async () => fakeDb,
    getDirectory: () => ({
      findEmployee: async () => null,
      listDepartments: async () => [{ id: "d1", code: 98500, name: "C & IT", section: "N/A" }],
    }),
  });

  return { repo, qbCalls, updates, saves };
}

test("TypeORM getAllIncidents narrows vendor status safely (never widens to New)", async () => {
  const { repo, qbCalls } = makeFakeRepoEnv();
  const res = await repo.getAllIncidents(
    { status: "New" },
    { id: "v1", name: "Net Vendor", role: "network_amc", ticketNo: "network.amc" }
  );
  assert.equal(res.totalIncidents, 0);
  assert.deepEqual(res.incidents, []);
  const statusClause = qbCalls.find((c) => String(c.args[0]).includes("lowerStatuses"));
  assert.equal(statusClause, undefined);
});

test("TypeORM getAllIncidents uses LOWER() for case-insensitive priority/type filters", async () => {
  const { repo, qbCalls } = makeFakeRepoEnv();
  await repo.getAllIncidents(
    { priority: "high", incidentType: "network", requestor: "Somenath" },
    { id: "u1", name: "Admin", role: "sys_admin", ticketNo: "400001" }
  );
  const clauses = qbCalls.filter((c) => c.method === "Incident.andWhere").map((c) => String(c.args[0]));
  assert.ok(clauses.some((s) => s.includes("LOWER(incident.priority) IN (:...priorities)")));
  assert.ok(clauses.some((s) => s.includes("LOWER(incidentType.name) = LOWER(:filterTypeName)")));
  assert.ok(clauses.some((s) => s.includes("LOWER(requestor.name) LIKE :reqPattern")));
});

test("TypeORM getAllIncidents takes several priorities at once, in lower case, and ignores unknown words", async () => {
  const { repo, qbCalls } = makeFakeRepoEnv();
  await repo.getAllIncidents({ priority: "High,low,urgent" }, { id: "u1", name: "Admin", role: "sys_admin", ticketNo: "400001" });
  const call = qbCalls.find((c) => c.method === "Incident.andWhere" && String(c.args[0]).includes("priorities"));
  assert.ok(call, "a priority clause is added");
  assert.deepEqual((call!.args[1] as { priorities: string[] }).priorities, ["low", "high"]);
});

test("TypeORM updateIncident locks type and uses app-generated UUID for AuditEntry", async () => {
  const { repo, updates, saves } = makeFakeRepoEnv();
  await repo.updateIncident(
    "I1",
    { newType: "INTRANET", comment: "Corrected type" },
    { id: "u1", name: "Admin", role: "admin", ticketNo: "300001" }
  );
  assert.equal(updates.length, 1);
  assert.deepEqual(updates[0].data, { incidentTypeId: "t-int", isTypeLocked: true });
  assert.equal(saves.length, 1);
  const audit = saves[0].entity as { id: string; action: string; comment: string };
  assert.equal(audit.id.length, 36);
  assert.equal(audit.action, "Incident Type Changed");
  assert.match(audit.comment, /Incident Type changed from "NETWORK" to "INTRANET"\./);
});

test("TypeORM getAllIncidents sanitises the page and the limit that come from the address", async () => {
  const { repo } = makeFakeRepoEnv();
  const admin = { id: "u1", name: "Admin", role: "sys_admin", ticketNo: "400001" };

  // A negative, zero or non-numeric page is page 1 (never a negative offset); one incident exists, so page 1 returns it.
  for (const page of ["-3", "0", "abc"]) {
    const res = await repo.getAllIncidents({ page, limit: "10" }, admin);
    assert.equal(res.currentPage, 1, `page=${page}`);
    assert.equal(res.incidents.length, 1, `page=${page}`);
  }

  // A zero, negative or non-numeric limit falls back to the default of 20; a huge one is capped at 200.
  assert.equal((await repo.getAllIncidents({ limit: "0" }, admin)).totalPages, 1);
  assert.equal((await repo.getAllIncidents({ limit: "-5" }, admin)).totalPages, 1);
  assert.equal((await repo.getAllIncidents({ limit: "xyz" }, admin)).totalPages, 1);
  assert.equal((await repo.getAllIncidents({ limit: "999999" }, admin)).totalPages, 1);
});

test("TypeORM findRecentDuplicate looks only at this person's incidents since the given time, and matches on the whole submission", async () => {
  const { repo, qbCalls } = makeFakeRepoEnv();
  const since = new Date("2026-12-12T10:00:00Z");
  // the fake returns one stored incident with no title, description, place or contact
  const other = await repo.findRecentDuplicate("u1", since, { incidentType: "NETWORK", jobTitle: "No network", description: "LAN is down" });
  assert.equal(other, null);
  const same = await repo.findRecentDuplicate("u1", since, {});
  assert.equal(same?.id, "I1");
  const clauses = qbCalls.filter((c) => c.method === "Incident.where" || c.method === "Incident.andWhere").map((c) => String(c.args[0]));
  assert.ok(clauses.some((s) => s.includes("incident.requestorId = :requestorId")));
  assert.ok(clauses.some((s) => s.includes("incident.reportedOn >= :since")));
});

test("TypeORM: the two vendors' lists hold only incidents referred to them (or raised before the rule began)", async () => {
  for (const role of ["network_amc", "biometric_amc"]) {
    const { repo, qbCalls } = makeFakeRepoEnv();
    await repo.getAllIncidents({}, { id: "v1", name: "Vendor", role, ticketNo: "vendor" });
    const gate = qbCalls.find((c) => c.method === "Incident.andWhere" && String(c.args[0]).includes("vendorGateFrom"));
    assert.ok(gate, role);
    assert.match(String(gate?.args[0]), /EXISTS/);
    assert.equal((gate?.args[1] as { referralAction: string }).referralAction, "Referred to Vendor");
  }
  const { repo, qbCalls } = makeFakeRepoEnv();
  await repo.getAllIncidents({}, { id: "a1", name: "Admin", role: "admin", ticketNo: "400001" });
  assert.equal(qbCalls.some((c) => String(c.args[0]).includes("vendorGateFrom")), false, "staff lists are not gated");
});
