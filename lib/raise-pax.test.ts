// lib/raise-pax.test.ts
// The PAX directory rules (lib/raise-pax.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { mergePax, paxSighting, paxToOffer, paxSuggestion, PAX_CONFIRM_DAYS } from "./raise-pax";

test("a department PAX at a location is recorded as a sighting of that day, with the department and the location in capitals, and no person", () => {
  const s = paxSighting(" 42046 ", "  sms-ii   control room ", 12345, "2026-12-08")!;
  assert.deepEqual(s, { departmentCode: 12345, locationKey: "sms-ii control room", location: "SMS-II CONTROL ROOM", paxNo: "42046", seenOn: "2026-12-08" });
  assert.ok(!("ticketNo" in s), "a PAX is not a personal number: no ticket number is ever kept");
});

test("nothing is recorded for a CUG, a number of the wrong shape, or a missing location or department", () => {
  assert.equal(paxSighting("9434791234", "Room 1", 12345, "2026-12-08"), null, "an executive's CUG is personal");
  for (const bad of ["12345", "4204", "420466", "4204a", ""]) assert.equal(paxSighting(bad, "Room 1", 12345, "2026-12-08"), null, bad);
  assert.equal(paxSighting("42046", "   ", 12345, "2026-12-08"), null);
  assert.equal(paxSighting("42046", "Room 1", null, "2026-12-08"), null);
  assert.equal(paxSighting("42046", "Room 1", undefined, "2026-12-08"), null);
});

test("a number seen on one day only is not offered: a typing mistake never reaches the Contact Number box", () => {
  assert.equal(PAX_CONFIRM_DAYS, 2);
  assert.deepEqual(paxToOffer([{ paxNo: "42046", days: 9 }, { paxNo: "42064", days: 1 }]), ["42046"], "the real number wins, the one-off typo is dropped");
  assert.deepEqual(paxToOffer([{ paxNo: "42064", days: 1 }]), []);
  assert.deepEqual(paxToOffer([]), []);
});

test("the numbers seen enough are offered most-seen first, ties by number", () => {
  assert.deepEqual(paxToOffer([{ paxNo: "42050", days: 3 }, { paxNo: "42046", days: 7 }, { paxNo: "42011", days: 3 }]), ["42046", "42011", "42050"]);
});

test("one PAX is filled in, several are offered as a list, none gives nothing, and an executive is never offered one", () => {
  assert.deepEqual(paxSuggestion(false, ["42046"]), { fill: "42046", choices: [] });
  assert.deepEqual(paxSuggestion(false, ["42046", "42050"]), { fill: "", choices: ["42046", "42050"] });
  assert.deepEqual(paxSuggestion(false, []), { fill: "", choices: [] });
  assert.deepEqual(paxSuggestion(true, ["42046"]), { fill: "", choices: [] });
});

test("the master directory's numbers come first, then the ones people used, and no number twice", () => {
  assert.deepEqual(mergePax(["40926", "42043"], ["42043", "42046"]), ["40926", "42043", "42046"]);
  assert.deepEqual(mergePax([], ["42046"]), ["42046"]);
  assert.deepEqual(mergePax(["40926"], []), ["40926"]);
  assert.deepEqual(mergePax([], []), []);
});
