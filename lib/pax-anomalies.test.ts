// lib/pax-anomalies.test.ts
// The differences between the sightings and the master PAX directory (lib/pax-anomalies.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { ANOMALY_KINDS, findPaxAnomalies, showDay, type PaxSightingTotal } from "./pax-anomalies";

const DIR = [
  { deptName: "CISF", location: "Tumla Gate", number: "40926" },
  { deptName: "CISF", location: "Tumla Gate", number: "42043" },
  { deptName: "Stores", location: "Main Gate", number: "42555" },
];
const NAMES = new Map([[1, "CISF"], [2, "Stores"], [3, "Civil"]]);
const seen = (departmentCode: number, location: string, paxNo: string, days: number, lastSeen = "2026-12-08"): PaxSightingTotal => ({ departmentCode, location, paxNo, days, lastSeen });

test("a number the directory lists for that place is no anomaly", () => {
  assert.deepEqual(findPaxAnomalies([seen(1, "TUMLA GATE", "42043", 5)], DIR, NAMES), []);
});

test("a place the directory has no line for is 'new-place'", () => {
  const [a] = findPaxAnomalies([seen(3, "CIVIL STORE YARD", "44444", 3)], DIR, NAMES);
  assert.equal(a.kind, "new-place");
  assert.equal(a.departmentName, "Civil");
  assert.deepEqual(a.directoryNumbers, []);
});

test("another number at a place the directory knows is 'different-number', and the directory's numbers are named", () => {
  const [a] = findPaxAnomalies([seen(1, "TUMLA GATE", "44444", 2)], DIR, NAMES);
  assert.equal(a.kind, "different-number");
  assert.deepEqual(a.directoryNumbers, ["40926", "42043"]);
  assert.match(ANOMALY_KINDS[a.kind].explain(a), /40926, 42043.*44444/);
});

test("a number the directory lists for another place is 'number-elsewhere', and says where", () => {
  const [a] = findPaxAnomalies([seen(1, "TUMLA GATE", "42555", 1)], DIR, NAMES);
  assert.equal(a.kind, "number-elsewhere");
  assert.equal(a.listedFor, "Stores · Main Gate");
});

test("the most-used come first, then the latest", () => {
  const list = findPaxAnomalies([seen(3, "A", "44441", 1, "2026-12-09"), seen(3, "B", "44442", 4, "2026-12-01"), seen(3, "C", "44443", 1, "2026-12-10")], DIR, NAMES);
  assert.deepEqual(list.map((x) => x.paxNo), ["44442", "44443", "44441"]);
});

test("a department with no name still gets a report, never a crash", () => {
  assert.equal(findPaxAnomalies([seen(99, "SOMEWHERE", "44444", 1)], DIR, NAMES)[0].kind, "new-place");
});

test("a day is shown as 08 Dec 2026", () => {
  assert.equal(showDay("2026-12-08"), "08 Dec 2026");
  assert.equal(showDay("nonsense"), "nonsense");
});
