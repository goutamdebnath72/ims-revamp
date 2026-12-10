// lib/incident-handlers.test.ts — the two names at the right end of the results table.
import test from "node:test";
import assert from "node:assert/strict";
import { pickHandlers, nameKey } from "./incident-handlers";

const staff = new Map<string, string>([
  ["asha admin", "admin"],
  ["sam super", "sys_admin"],
  ["tara telecom", "telecom_user"],
  ["eli etl", "etl"],
  ["vik vendor", "network_amc"],
]);
const at = (n: number) => new Date(Date.UTC(2026, 11, 1, 10, n));

test("the first admin is the one who took the call, the last support person is the last commenter", () => {
  const r = pickHandlers([
    { author: "Asha Admin", timestamp: at(1) },
    { author: "Tara Telecom", timestamp: at(5) },
    { author: "Sam Super", timestamp: at(9) },
  ], staff);
  assert.deepEqual(r, { receivedBy: "Asha Admin", lastCommentBy: "Sam Super" });
});

test("a vendor or telecom writing first does not count as the call being taken", () => {
  const r = pickHandlers([
    { author: "Tara Telecom", timestamp: at(1) },
    { author: "Sam Super", timestamp: at(2) },
  ], staff);
  assert.equal(r.receivedBy, "Sam Super");
  assert.equal(r.lastCommentBy, "Sam Super");
});

test("the employee's own entries are not counted for either column", () => {
  const r = pickHandlers([
    { author: "Asha Admin", timestamp: at(1) },
    { author: "Ravi Employee", timestamp: at(8) },
  ], staff);
  assert.deepEqual(r, { receivedBy: "Asha Admin", lastCommentBy: "Asha Admin" });
});

test("entries are read in time order, whatever order they arrive in", () => {
  const r = pickHandlers([
    { author: "Vik Vendor", timestamp: at(9) },
    { author: "Sam Super", timestamp: at(3) },
    { author: "Asha Admin", timestamp: at(1) },
  ], staff);
  assert.deepEqual(r, { receivedBy: "Asha Admin", lastCommentBy: "Vik Vendor" });
});

test("names match without regard to case or stray spaces; the name shows as written, trimmed", () => {
  const r = pickHandlers([{ author: "  ASHA admin ", timestamp: at(1) }], staff);
  assert.deepEqual(r, { receivedBy: "ASHA admin", lastCommentBy: "ASHA admin" });
  assert.equal(nameKey("  A B "), "a b");
});

test("no trail, or nobody from the support side, gives nothing", () => {
  assert.deepEqual(pickHandlers([], staff), { receivedBy: null, lastCommentBy: null });
  assert.deepEqual(pickHandlers([{ author: "Ravi Employee", timestamp: at(1) }], staff), { receivedBy: null, lastCommentBy: null });
});

test("timestamps given as text are read too", () => {
  const r = pickHandlers([
    { author: "Sam Super", timestamp: "2026-12-01T10:05:00Z" },
    { author: "Asha Admin", timestamp: "2026-12-01T10:01:00Z" },
  ], staff);
  assert.deepEqual(r, { receivedBy: "Asha Admin", lastCommentBy: "Sam Super" });
});
