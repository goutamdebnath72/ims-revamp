// lib/public-people.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/public-people.test.ts   (it also runs with `npm test`)
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { PRIVATE_KEYS, keptFor, userForViewer, withoutPrivateFields } from "./public-people";

const person = { id: "u1", role: "standard", name: "A B", ticketNo: "111111", designation: "Manager", contactNo: "9000000000", password: "$2b$10$hash", sailPNo: "P123", emailId: "a@b.in", emailIdNic: "a@nic.in", essUserId: "111111", passwordLastChanged: new Date("2026-12-01T00:00:00Z"), department: { id: "d1", code: 98540, name: "C&IT" } };

test("the private keys are taken out of an incident at every depth, and everything else stays", () => {
  const incident = { id: "i1", reportedOn: new Date("2026-12-02T10:00:00Z"), requestor: person, affectedUser: { ...person, ticketNo: "222222" }, auditTrail: [{ id: "a1", author: "A B" }] };
  const out = withoutPrivateFields({ incidents: [incident], totalPages: 1 });
  const text = JSON.stringify(out);
  for (const k of PRIVATE_KEYS) assert.ok(!text.includes(`"${k}"`), k);
  assert.ok(!text.includes("$2b$10$hash") && !text.includes("P123") && !text.includes("a@b.in"));
  assert.equal(out.incidents[0].requestor.contactNo, "9000000000");
  assert.equal(out.incidents[0].requestor.department.code, 98540);
  assert.equal(out.incidents[0].reportedOn as unknown as string, "2026-12-02T10:00:00.000Z");
  assert.equal(out.totalPages, 1);
});

test("null and plain values pass through", () => {
  assert.equal(withoutPrivateFields(null), null);
  assert.deepEqual(withoutPrivateFields({ a: 1, b: [1, 2] }), { a: 1, b: [1, 2] });
});

test("the lookup gives an ordinary employee another person's name, ticket, designation, department and contact number, but not the last password change", () => {
  const out = userForViewer(person, { role: "standard", ticketNo: "999999" }) as Record<string, unknown>;
  assert.deepEqual(Object.keys(out).sort(), ["contactNo", "department", "designation", "id", "name", "role", "ticketNo"]);
});

test("an administrator and the person himself also get the last password change; nobody gets the private keys", () => {
  for (const viewer of [{ role: "admin", ticketNo: "1" }, { role: "sys_admin", ticketNo: "1" }, { role: "standard", ticketNo: "111111" }]) {
    const out = userForViewer(person, viewer) as Record<string, unknown>;
    assert.ok("passwordLastChanged" in out);
    for (const k of PRIVATE_KEYS) assert.ok(!(k in out), k);
  }
});

test("an administrator keeps the SAIL P/No on an incident (the SAP reset needs it); nobody else does, and the rest stays private for all", () => {
  const incident = { requestor: person };
  for (const role of ["admin", "sys_admin"]) {
    const out = JSON.stringify(withoutPrivateFields(incident, keptFor({ role })));
    assert.ok(out.includes("P123"));
    assert.ok(!out.includes("$2b$10$hash") && !out.includes("a@b.in") && !out.includes("essUserId"));
  }
  for (const role of ["standard", "network_amc", "telecom_dept", undefined]) assert.ok(!JSON.stringify(withoutPrivateFields(incident, keptFor({ role }))).includes("P123"), String(role));
  assert.deepEqual(keptFor(null), []);
});

// A guard over the SOURCE: every route that answers with an incident passes it through withoutPrivateFields, so a new route cannot forget.
const ROOT = join(import.meta.dirname, "..", "app", "api", "incidents");
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : n === "route.ts" ? [p] : []; });

test("every incident route filters its answer", () => {
  const missing: string[] = [];
  for (const f of files(ROOT)) {
    const src = readFileSync(f, "utf8");
    // answers that carry data (not just { error } or { ok }): any NextResponse.json( whose argument is not an object literal
    const bare = src.match(/NextResponse\.json\((?!\s*\{|withoutPrivateFields\()/g);
    if (bare) missing.push(f.slice(ROOT.length) + " (" + bare.length + ")");
  }
  assert.deepEqual(missing, []);
});
