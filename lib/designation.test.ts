// lib/designation.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/designation.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { nameWithDesignation, officerDesignation } from "./designation";

test("the plant's short forms are used for the five grades it says short", () => {
  assert.equal(officerDesignation("General Manager"), "GM");
  assert.equal(officerDesignation("Asst. General Manager"), "AGM");
  assert.equal(officerDesignation("Dy. General Manager"), "DGM");
  assert.equal(officerDesignation("Chief General Manager"), "CGM");
  assert.equal(officerDesignation("  general   manager "), "GM");
});

test("any other designation is shown as the table has it", () => {
  assert.equal(officerDesignation("Medical Officer"), "Medical Officer");
  assert.equal(officerDesignation("Sr. Deputy Director"), "Sr. Deputy Director");
});

test("a pay grade, an empty value and N/A are not designations: nothing is shown", () => {
  for (const v of ["S-11", "s-4", "S 7", "S10", "", "  ", "N/A", "n/a", null, undefined]) assert.equal(officerDesignation(v), null, String(v));
});

test("the name is written alone when there is nothing to show, and never with null", () => {
  assert.equal(nameWithDesignation("RAKESH OJHA", "General Manager"), "RAKESH OJHA, GM");
  assert.equal(nameWithDesignation("RAVI KANT OJHA", "S-10"), "RAVI KANT OJHA");
  assert.equal(nameWithDesignation("SOMEONE", null), "SOMEONE");
  assert.equal(nameWithDesignation(null, "General Manager"), "");
});
