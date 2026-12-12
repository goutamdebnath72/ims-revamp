// lib/mrs-pax.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/mrs-pax.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { etlPaxNumbers, isEtlDepartment, isMrsDepartment, mrsPaxNumbers } from "./mrs-pax";

const row = (deptName: string, number: string, location = "") => ({ deptName, location, number });

test("MRS Control and its spellings are MRS", () => {
  for (const n of ["MRS Control", "MRS", "mrs (Electrical)", "M.R.S", "M R S Control", "MRS-Control"]) assert.equal(isMrsDepartment(n), true, n);
});

test("another department is not, even when its name has the letters inside a word", () => {
  for (const n of ["C & IT", "Telecom", "Mrsomething", "Hmrs", "Electrical Maintenance", ""]) assert.equal(isMrsDepartment(n), false, n);
});

test("the MRS numbers come out in the directory's order, each once", () => {
  const rows = [row("Civil", "40001"), row("MRS Control", "41694", "Electrical Complain"), row("MRS Control", "42222", "Electrical Complain"), row("MRS Control", "41694", "Another place"), row("C & IT", "42046")];
  assert.deepEqual(mrsPaxNumbers(rows), ["41694", "42222"]);
});

test("no MRS row, or an empty number, gives nothing", () => {
  assert.deepEqual(mrsPaxNumbers([row("Civil", "40001")]), []);
  assert.deepEqual(mrsPaxNumbers([row("MRS Control", " ")]), []);
  assert.deepEqual(mrsPaxNumbers([]), []);
});

test("ETL and its spellings are ETL, nothing else is", () => {
  for (const n of ["ETL", "E.T.L", "E T L", "ETL (Hardware)"]) assert.equal(isEtlDepartment(n), true, n);
  for (const n of ["MRS Control", "Retail", "Etlx", ""]) assert.equal(isEtlDepartment(n), false, n);
  assert.deepEqual(etlPaxNumbers([row("ETL", "43001"), row("MRS Control", "41694"), row("E.T.L", "43002"), row("ETL", "43001")]), ["43001", "43002"]);
});
