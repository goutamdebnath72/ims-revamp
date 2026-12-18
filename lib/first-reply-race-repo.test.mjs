// lib/first-reply-race-repo.test.mjs
// Run: npm test   (no database, no server)
// Pins, through the real repository (lib/incident-repo-typeorm.ts) against an in-memory fake, what happens when two people send a first reply to the same incident (lib/first-reply-race.ts):
// the more senior one stands and the junior's entry is deleted; an equal or more junior later one is refused and writes nothing; and the incident is locked for each update.
import test from "node:test";
import assert from "node:assert/strict";
import { createEntities } from "./db/entities.ts";
import { createIncidentRepository } from "./incident-repo-typeorm.ts";
import { FirstReplyRefused } from "./first-reply-race.ts";
import { composeFirstReply } from "./field-report.ts";

const entities = createEntities("ims_test");
const types = { NETWORK: { id: "t-net", name: "NETWORK" } };
const PEOPLE = { "100001": { name: "Junior Jay", designation: "Dy. Manager" }, "100002": { name: "Senior Sam", designation: "General Manager" }, "100003": { name: "Equal Eli", designation: "Dy. Manager" } };
const text = (issue) => composeFirstReply({ line: "Call received from A B, at now.", understood: "no", clarified: "caller", issue, action: "reset it" });

let store, locked;
const reset = (status = "New") => {
  locked = 0;
  store = { incident: { id: "I1", status, priority: "Medium", isTypeLocked: false, isPriorityLocked: false, originalType: "NETWORK", originalPriority: "Medium", incidentTypeId: "t-net", incidentType: types.NETWORK, assignedTeam: "C&IT", telecomTasks: [] }, audit: [] };
};
const makeQb = (name) => {
  const qb = {};
  for (const m of ["innerJoin", "leftJoin", "leftJoinAndSelect", "where", "andWhere", "select", "orderBy"]) qb[m] = () => qb;
  qb.setLock = (mode) => { if (mode === "pessimistic_write") locked++; return qb; };
  qb.getMany = async () => (name === "User" ? Object.entries(PEOPLE).map(([ticketNo, p]) => ({ name: p.name, ticketNo })) : []);
  qb.getOne = async () => ({ ...store.incident });
  return qb;
};
const manager = {
  getRepository(schema) {
    const name = schema?.options?.name;
    return {
      createQueryBuilder: () => makeQb(name),
      find: async () => (name === "AuditEntry" ? [...store.audit] : name === "IncidentType" ? Object.values(types) : []),
      findOne: async ({ where }) => (name === "IncidentType" ? types[where?.name] ?? null : name === "Incident" ? { ...store.incident, auditTrail: [...store.audit] } : null),
      create: (d) => d,
      save: async (d) => { if (name === "AuditEntry") store.audit.push(d); return d; },
      update: async (_c, d) => { if (name === "Incident") Object.assign(store.incident, d); },
      delete: async (c) => { if (name === "AuditEntry") store.audit = store.audit.filter((e) => e.id !== c.id); },
    };
  },
};
const repo = createIncidentRepository({
  getDb: async () => ({ schema: "ims_test", entities, dataSource: { ...manager, transaction: async (fn) => fn(manager) } }),
  getDirectory: () => ({ findEmployee: async () => null, listDepartments: async () => [], listPeopleByTicket: async (tickets) => tickets.filter((t) => PEOPLE[t]).map((t) => ({ ticketNo: t, designation: PEOPLE[t].designation })) }),
});
const user = (ticketNo) => ({ id: `u${ticketNo}`, name: PEOPLE[ticketNo].name, role: "admin", ticketNo });
const send = (ticketNo, issue) => repo.updateIncident("I1", { comment: text(issue), status: "Processed", firstReply: true }, user(ticketNo));
const comments = () => store.audit.map((e) => e.comment.split("\n")[1]);

test("the first reply to arrive is saved, and every update takes the lock on the incident", async () => {
  reset();
  await send("100001", "junior's words");
  assert.equal(store.audit.length, 1);
  assert.equal(store.incident.status, "Processed");
  assert.equal(locked, 1);
});

test("a more senior sender's reply replaces the junior's, which is deleted", async () => {
  reset();
  await send("100001", "junior's words");
  await send("100002", "senior's words");
  assert.deepEqual(comments(), ["Issue understood: senior's words"]);
  assert.equal(store.audit[0].author, "Senior Sam");
});

test("an equal or more junior later reply is refused and writes nothing", async () => {
  reset();
  await send("100002", "senior's words");
  await assert.rejects(() => send("100001", "junior's words"), FirstReplyRefused);
  reset();
  await send("100001", "first words");
  await assert.rejects(() => send("100003", "equal's words"), (e) => e instanceof FirstReplyRefused && /^Junior Jay has already replied to this incident, so your first reply was not kept/.test(e.message));
  assert.deepEqual(comments(), ["Issue understood: first words"]);
});

test("a reply not marked as a first reply is never judged: it is an ordinary comment", async () => {
  reset("Processed");
  await repo.updateIncident("I1", { comment: "Will come at 3 pm", status: "Processed" }, user("100001"));
  await repo.updateIncident("I1", { comment: "Also checking", status: "Processed" }, user("100003"));
  assert.equal(store.audit.length, 2);
});
