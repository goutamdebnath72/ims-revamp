// lib/raise-location.test.ts
// The Location memory rules (lib/raise-location.ts): who is offered what, what a department change does, and what is kept after an incident.
import test from "node:test";
import assert from "node:assert/strict";
import { cleanPlace, placeKey, placesFor, suggestionFor, planRemember, EXECUTIVE_PLACES_KEPT, type PlaceRow } from "./raise-location";

const row = (place: string, dept: number, day: number): PlaceRow => ({ placeKey: placeKey(place), place, departmentCode: dept, usedAt: new Date(Date.UTC(2026, 11, day)) });

test("a place is cleaned of stray spaces, and the same place in another case is the same place", () => {
  assert.equal(cleanPlace("  SMS-II   Control  Room "), "SMS-II CONTROL ROOM", "always capitals");
  assert.equal(placeKey("SMS-II  Control Room"), placeKey(" sms-ii control room"));
  assert.equal(cleanPlace(null), "");
  assert.equal(cleanPlace("x".repeat(400)).length, 255);
});

test("only the places of the CURRENT department are offered, newest first, each once", () => {
  const rows = [row("Old Shop", 111, 7), row("Control Room", 222, 1), row("Room 204", 222, 5), row("control room", 222, 3)];
  assert.deepEqual(placesFor(rows, 222), ["ROOM 204", "CONTROL ROOM"]);
  assert.deepEqual(placesFor(rows, 333), [], "moved to another department: nothing is offered");
  assert.deepEqual(placesFor(rows, null), []);
  assert.deepEqual(placesFor(rows, undefined), []);
});

test("the box opens with the newest place; only an executive with more than one also gets the list", () => {
  assert.deepEqual(suggestionFor(false, ["A", "B"]), { fill: "A", choices: [] });
  assert.deepEqual(suggestionFor(false, []), { fill: "", choices: [] }, "first time: empty");
  assert.deepEqual(suggestionFor(true, []), { fill: "", choices: [] }, "first time: empty, like everybody");
  assert.deepEqual(suggestionFor(true, ["A"]), { fill: "A", choices: [] }, "one place: filled, no chevron");
  assert.deepEqual(suggestionFor(true, ["B", "A"]), { fill: "B", choices: ["B", "A"] }, "two places: filled with the newest, chevron lists both");
});

test("whatever case the places arrive in, the box gets capitals", () => {
  assert.deepEqual(suggestionFor(true, ["Room 204", "control room"]), { fill: "ROOM 204", choices: ["ROOM 204", "CONTROL ROOM"] });
});

test("raising an incident remembers its place; nothing to remember without a place or a department", () => {
  const now = new Date(Date.UTC(2026, 11, 8));
  for (const exec of [false, true]) {
    const plan = planRemember([], "  Room 204 ", 222, now, exec)!;
    assert.deepEqual(plan.write, { placeKey: "room 204", place: "ROOM 204", departmentCode: 222, usedAt: now });
    assert.deepEqual(plan.erase, []);
    assert.equal(planRemember([], "   ", 222, now, exec), null);
    assert.equal(planRemember([], "Room 204", null, now, exec), null);
  }
});

test("a non-executive keeps ONE place: a different one replaces the old, the same one just stays", () => {
  const now = new Date(Date.UTC(2026, 11, 20));
  assert.deepEqual(planRemember([row("Room 204", 222, 1)], "Control Room", 222, now, false)!.erase, ["room 204"]);
  assert.deepEqual(planRemember([row("Room 204", 222, 1)], "room  204", 222, now, false)!.erase, [], "the same place in other letters is not a new place");
});

test("an executive keeps the new place alongside the old ones, in the same department", () => {
  const now = new Date(Date.UTC(2026, 11, 20));
  assert.deepEqual(planRemember([row("Room 204", 222, 1)], "Control Room", 222, now, true)!.erase, []);
});

test("a department change erases the places of the old department, for everybody", () => {
  for (const exec of [false, true]) {
    const plan = planRemember([row("Old Shop", 111, 1), row("Old Yard", 111, 2)], "New Office", 222, new Date(), exec)!;
    assert.deepEqual(plan.erase.sort(), ["old shop", "old yard"]);
  }
});

test("an executive keeps only the newest EXECUTIVE_PLACES_KEPT places", () => {
  const now = new Date(Date.UTC(2026, 11, 28));
  const full = Array.from({ length: EXECUTIVE_PLACES_KEPT }, (_, i) => row(`place ${i}`, 222, i + 1));
  assert.deepEqual(planRemember(full, "place 3", 222, now, true)!.erase, [], "a place used again: nothing to erase");
  assert.deepEqual(planRemember(full, "brand new", 222, now, true)!.erase, ["place 0"], "the oldest goes to make room");
});
