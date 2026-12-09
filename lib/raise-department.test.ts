// lib/raise-department.test.ts
// The department box of the Raise form fills itself (lib/raise-department.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { matchDepartment, planDepartment } from "./raise-department";
import { whoIsItAbout } from "./raise-subject";
import type { DepartmentDTO } from "./types";

const LIST: DepartmentDTO[] = [
  { id: "d1", code: 98540, name: "C & IT (TECH)" },
  { id: "d2", code: 12345, name: "Blast Furnace" },
];
const ME = { ticketNo: "400001", code: 98540 };

test("a department is found by its code only; the code may arrive as text", () => {
  assert.equal(matchDepartment(LIST, { code: 12345 })?.id, "d2");
  assert.equal(matchDepartment(LIST, { code: "12345" })?.id, "d2");
});

test("the name and the id are never used: a record with the right name but another code does not match", () => {
  assert.equal(matchDepartment(LIST, { code: 1, name: "Blast Furnace", id: "d2" } as never), null);
});

test("nothing matches when the record has no code or an unknown one", () => {
  assert.equal(matchDepartment(LIST, null), null);
  assert.equal(matchDepartment(LIST, {}), null);
  assert.equal(matchDepartment(LIST, { code: null }), null);
  assert.equal(matchDepartment(LIST, { code: "" }), null);
  assert.equal(matchDepartment(LIST, { code: "abc" }), null);
  assert.equal(matchDepartment(LIST, { code: 1 }), null);
});

test("for yourself the department is your own; the box is filled at once", () => {
  const who = whoIsItAbout({ essPasswordType: false, essAffected: undefined, otherMode: false, otherFound: undefined, me: ME });
  assert.deepEqual(planDepartment(LIST, who), { kind: "known", id: "d1", name: "C & IT (TECH)" });
});

test("for another person the box waits for the verified ticket, then takes that person's department, not yours", () => {
  const waiting = whoIsItAbout({ essPasswordType: false, essAffected: undefined, otherMode: true, otherFound: undefined, me: ME });
  assert.deepEqual(planDepartment(LIST, waiting), { kind: "waiting" });
  const found = whoIsItAbout({ essPasswordType: false, essAffected: undefined, otherMode: true, otherFound: { ticketNo: "222222", code: 12345 }, me: ME });
  assert.deepEqual(planDepartment(LIST, found), { kind: "known", id: "d2", name: "Blast Furnace" });
});

test("an ESS password reset is about the affected colleague, even when the signed-in person is not raising for another", () => {
  const w = whoIsItAbout({ essPasswordType: true, essAffected: { ticketNo: "222222", code: 12345 }, otherMode: false, otherFound: undefined, me: ME });
  assert.deepEqual(planDepartment(LIST, w), { kind: "known", id: "d2", name: "Blast Furnace" });
  assert.deepEqual(planDepartment(LIST, whoIsItAbout({ essPasswordType: true, essAffected: undefined, otherMode: false, otherFound: undefined, me: ME })), { kind: "waiting" });
});

test("while the list is on its way the box says loading; a department the list lacks sends the person to the choice list", () => {
  const me = { known: true as const, department: ME };
  assert.deepEqual(planDepartment(undefined, me), { kind: "loading" });
  assert.deepEqual(planDepartment(LIST, { known: true, department: { code: 1 } }), { kind: "choose" });
  assert.deepEqual(planDepartment(LIST, { known: true, department: null }), { kind: "choose" });
});
