// The PAX directory check (my rule, 2026-12-22): every IMS admin and system admin may change the PAX directory by default; the HOD of C&IT can withdraw it. A card is ONE thing: the whole card is the button for a person who may, plain information with the reason for a person who may not.
// The decision is the intranet's (its sql 36); IMS only asks whether the right was withdrawn (lib/paxRights.ts). These tests read the files, because the screens need a signed-in browser.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { paxRightOf } from "./paxRights";

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf8");

test("no ticket, no button: the right of nobody is unknown", async () => {
  assert.equal(await paxRightOf(""), "unknown");
  assert.equal(await paxRightOf(null), "unknown");
});

test("a card that may be pressed is one link around the whole card; a card that may not has no link and no button", () => {
  const src = read("components", "pax", "PaxAnomalyList.tsx");
  assert.match(src, /right === "yes" && intranet/);
  assert.match(src, /<a\s[^>]*onClick=\{openIntranetBy\(href\)\}/s);
  // the plain card (no right) holds no anchor and no link button of its own (the bin that deletes a card is the same on both: lib/pax-dismiss.test.ts)
  const plain = src.slice(src.indexOf("return (\n          <li key={key} className={cn(CARD,"));
  assert.ok(plain.length > 0 && plain.length < src.length / 2);
  assert.doesNotMatch(plain, /<a[\s>]|<button|IntranetLink/);
  assert.match(src, /withdrawn:/);
  assert.match(src, /unknown:/);
});

test("the page offers the 'Open the PAX editor' button only to a person who may, and its sentence follows the right", () => {
  const src = read("app", "(main)", "pax-check", "page.tsx");
  assert.match(src, /state\.right === "yes" && state\.intranetUrl/);
  assert.match(src, /mayOpenEditor && <IntranetLink/);
  assert.match(read("components", "pax", "PaxCheckBody.tsx"), /withdrawn: "The HOD of C&IT has withdrawn your right/); // the sentence follows the right
  assert.doesNotMatch(src, /Only the HOD of C&amp;IT, or the person the HOD has authorised, can add/);
});

test("the route says whether this admin may, and can answer only the number of waiting cards for the sidebar", () => {
  const src = read("app", "api", "admin", "pax-check", "route.ts");
  assert.match(src, /paxRightOf\(session\.user\.ticketNo\)/);
  assert.match(src, /searchParams\.get\("count"\) === "1"/);
});

test("the sidebar shows the number of waiting cards on the PAX Directory Check item, for the admin and the system admin only", () => {
  const src = read("components", "AppLayout.tsx");
  assert.match(src, /usePaxPending\(user\?\.role === "admin" \|\| user\?\.role === "sys_admin"\)/);
  assert.match(src, /item\.href === "\/pax-check" && paxPending > 0/);
});

test("the withdrawn list is read through the database port, in the Postgres adapter", () => {
  assert.match(read("lib", "db", "paxDirectoryPort.ts"), /paxRightWithdrawn\(ticketNo: string\): Promise<boolean>/);
  assert.match(read("lib", "db", "postgres", "paxDirectory.ts"), /facility_default_withdrawn WHERE facility = 'pax'/);
});

test("the check always reads the directory fresh, so a line the admin has just added makes its card go away", () => {
  // my rule, 2026-12-22: loadDirectory(0) once kept the old copy for ever (the age was negative); "fresh" is its own flag now
  assert.match(read("lib", "paxAnomalyRepo.ts"), /loadDirectory\(Date\.now\(\), true\)/);
  assert.doesNotMatch(read("lib", "paxAnomalyRepo.ts"), /loadDirectory\(0\)/);
});
