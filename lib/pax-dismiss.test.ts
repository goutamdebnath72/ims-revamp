// lib/pax-dismiss.test.ts
// Deleting a card of the PAX directory check (lib/pax-dismiss.ts): what a card is, what the browser may ask, and that a deletion touches nothing but the one small table of deleted cards.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dismissKey, readDeleteRequest, withoutDismissed } from "./pax-dismiss";
import { findPaxAnomalies } from "./pax-anomalies";

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf8");
const NAMES = new Map([[1, "CISF"], [2, "Stores"]]);
const DIR = [{ deptName: "CISF", location: "Tumla Gate", number: "40926" }];
const seen = (departmentCode: number, location: string, paxNo: string) => ({ departmentCode, location, paxNo, days: 1, lastSeen: "2026-12-23" });

test("the same place typed in other capitals or with extra spaces is the same card", () => {
  assert.equal(dismissKey(1, "DSP  HOSPITAL ", "45025"), dismissKey(1, "dsp hospital", "45025"));
  assert.notEqual(dismissKey(1, "DSP HOSPITAL", "45025"), dismissKey(2, "DSP HOSPITAL", "45025"));
  assert.notEqual(dismissKey(1, "DSP HOSPITAL", "45025"), dismissKey(1, "DSP HOSPITAL", "45026"));
});

test("a deleted card is left out, every other card stays in the same order", () => {
  const cards = findPaxAnomalies([seen(1, "TUMLA GATE", "44444"), seen(2, "MAIN GATE", "45555"), seen(1, "TUMLA GATE", "46666")], DIR, NAMES);
  assert.equal(cards.length, 3);
  const left = withoutDismissed(cards, new Set([dismissKey(2, "main gate", "45555")]));
  assert.deepEqual(left.map((c) => c.paxNo), cards.filter((c) => c.paxNo !== "45555").map((c) => c.paxNo));
  assert.equal(withoutDismissed(cards, new Set()).length, 3);
});

test("only a department code, a place and a five-digit PAX starting with 4 are accepted from the browser", () => {
  assert.deepEqual(readDeleteRequest({ departmentCode: 12, location: "DSP HOSPITAL", paxNo: "45025", extra: "ignored" }), { departmentCode: 12, location: "DSP HOSPITAL", paxNo: "45025" });
  for (const bad of [null, "x", [], {}, { departmentCode: "12", location: "A", paxNo: "45025" }, { departmentCode: 1.5, location: "A", paxNo: "45025" }, { departmentCode: 1, location: "  ", paxNo: "45025" }, { departmentCode: 1, location: "x".repeat(256), paxNo: "45025" }, { departmentCode: 1, location: "A", paxNo: "5025" }, { departmentCode: 1, location: "A", paxNo: "55025" }, { departmentCode: 1, location: "A", paxNo: "450256" }]) {
    assert.equal(readDeleteRequest(bad), null);
  }
});

test("deleting a card writes only to the table of deleted cards: the sightings (the Raise form and the intranet read them) and the directory are never changed", () => {
  const repo = read("lib", "paxAnomalyRepo.ts");
  assert.doesNotMatch(repo, /entities\.LocationPax\)\s*\.(?:delete|remove|update|insert|save|clear)/);
  assert.doesNotMatch(repo, /\.(?:delete|remove|update|save|clear|softDelete)\(/); // the only write is the insert of a deleted card
  assert.equal((repo.match(/\.insert\(/g) ?? []).length, 1);
  assert.match(repo, /getRepository<PaxCardDismissedRow>\(db\.entities\.PaxCardDismissed\)/);
  const raise = read("lib", "locationPaxRepo.ts"); // the Raise form's offer reads the sightings only
  assert.doesNotMatch(raise, /PaxCardDismissed|pax-dismiss/);
});

test("the sql file is locked like the sightings: the application login may only read and add", () => {
  const sql = read("sql", "postgres", "24_pax_card_dismissed.sql");
  assert.match(sql, /GRANT SELECT, INSERT ON ims\.pax_card_dismissed TO ims_app;/);
  assert.doesNotMatch(sql, /GRANT[^;]*(?:UPDATE|DELETE)/);
});

test("the delete route is for the admin and the system admin, from this site only, and limited", () => {
  const src = read("app", "api", "admin", "pax-check", "route.ts");
  const del = src.slice(src.indexOf("export async function DELETE"));
  assert.match(del, /role !== USER_ROLES\.ADMIN && role !== USER_ROLES\.SYS_ADMIN/);
  assert.match(del, /sameOrigin\(/);
  assert.match(del, /deleteLimit\.take\(/);
  assert.match(del, /readDeleteRequest\(/);
  assert.doesNotMatch(del, /paxRightOf/); // any admin may delete, whatever the right to change the directory (my request, 2026-12-24)
});

test("every card has a bin beside its link, never inside it, for every admin whatever the directory right", () => {
  const src = read("components", "pax", "PaxAnomalyList.tsx");
  assert.match(src, /onClick=\{\(\) => onDelete\(a\)\}/);
  assert.equal((src.match(/\{bin\}/g) ?? []).length, 2); // one in the pressable card, one in the plain card
  const link = src.slice(src.indexOf("<a\n"), src.indexOf("</a>"));
  assert.doesNotMatch(link, /<button|\{bin\}/);
  assert.match(read("components", "pax", "PaxCardDeleteDialog.tsx"), /variant="danger" once/); // the one-press rule
});
