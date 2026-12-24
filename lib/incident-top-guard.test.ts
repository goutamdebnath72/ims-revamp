// The top of an incident's page (my rule, 2026-12-23): the date and time come first and loudest for every incident; a group user's SAP ID stands out; the words "Multi User" are gone, it is "Group User" everywhere a person reads it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf8");

test("the hero starts with the raised-on date and time, and shows the group SAP ID of a group-user incident", () => {
  const hero = read("components", "incident", "details", "IncidentHero.tsx");
  assert.ok(hero.indexOf("<RaisedAt") > 0 && hero.indexOf("<RaisedAt") < hero.indexOf("<h1"), "the date and time must come before the title");
  assert.match(hero, /sap\.mode === "group" && <GroupIdMark loginId=\{sap\.loginId\} size="hero" \/>/);
});

test("the SAP step of the story shows the group ID through the same mark", () => {
  assert.match(read("components", "incident", "details", "SapAccountDetails.tsx"), /<GroupIdMark loginId=\{a\.loginId\} size="story" \/>/);
});

test("nobody reads 'Multi User' any more: the form, its messages, the checklist and the stored line say 'Group User'", () => {
  for (const f of [["components", "raise", "SapPasswordTriageSection.tsx"], ["components", "raise", "constants.ts"], ["lib", "raise-submit.ts"], ["lib", "raise-checklist.ts"], ["app", "api", "incidents", "route.ts"]]) {
    assert.doesNotMatch(read(...f), /multi[ -]user/i, f.join("/"));
  }
  assert.match(read("lib", "raise-submit.ts"), /`Group User \(SAP Sign-in ID:/);
});
