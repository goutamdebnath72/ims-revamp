// Page speed (my rule, 2026-12-22): the PAX check and the incident page read what they need together, fetch ahead when a person shows intent, and load code only when it is used. These tests read the files, because the speed itself can only be felt in a browser.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf8");

test("the PAX check reads the directory and the sightings together, and the route reads the check and the right together", () => {
  assert.match(read("lib", "paxAnomalyRepo.ts"), /const sightings = sightingTotals\(\);/);
  assert.match(read("app", "api", "admin", "pax-check", "route.ts"), /Promise\.all\(\[checkPax\(\), paxRightOf/);
  assert.match(read("lib", "paxDirectoryRepo.ts"), /Promise\.all\(\[getPaxDirectory\(\)\.listPax\(\), departmentNames\(now\)\]\)/);
});

test("the department names live longer than the directory lines", () => {
  const src = read("lib", "paxDirectoryRepo.ts");
  assert.match(src, /DEPARTMENT_NAMES_TTL_MS = 10 \* 60_000/);
});

test("the incident's designations are looked up while the names are turned into tickets, not after", () => {
  assert.match(read("lib", "incident-repo-typeorm.ts"), /Promise\.all\(\[peopleOfNames, livePeopleByTicket\(tickets, directory\)\]\)/);
});

test("the pictures of an incident are allowed by a small read of who it belongs to, not by the whole incident", () => {
  assert.match(read("app", "api", "incidents", "[id]", "images", "route.ts"), /canViewImages\(session\.user, await getIncidentOwners\(id\)\)/);
  assert.match(read("app", "api", "incidents", "[id]", "images", "[imageId]", "route.ts"), /canViewImages\(session\.user, await getIncidentOwners\(id\)\)/);
  assert.match(read("lib", "incident-repo-typeorm.ts"), /async function getIncidentOwners/);
});
