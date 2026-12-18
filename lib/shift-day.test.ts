// The night shift and the incident number: run under TZ=UTC (Vercel) and TZ=Asia/Kolkata (the laptop) and the answers must be the same.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import { getShiftTimestamps, getCurrentShift } from "./date-helpers";
import { rangeColumn, shiftDayOf, shiftOfHour, shiftStamps } from "./shift-day";

const at = (iso: string) => DateTime.fromISO(iso, { zone: "Asia/Kolkata" });

test("the number is the real date and time, also after midnight (no shift-day date, no 13 or 25 o'clock)", () => {
  assert.equal(shiftStamps(at("2026-12-18T01:30:00")).idTimestamp, "20261218013000");
  assert.equal(shiftStamps(at("2026-12-18T00:00:00")).idTimestamp, "20261218000000");
  assert.equal(shiftStamps(at("2026-12-18T05:59:59")).idTimestamp, "20261218055959");
  assert.equal(shiftStamps(at("2026-12-18T06:00:00")).idTimestamp, "20261218060000");
  assert.equal(shiftStamps(at("2026-12-18T23:59:59")).idTimestamp, "20261218235959");
});

test("the numbers sort as plain text in the order the incidents came (16 Dec 1:30 PM before 17 Dec 1:30 AM)", () => {
  assert.equal(shiftStamps(at("2026-12-16T13:30:00")).idTimestamp, "20261216133000");
  assert.equal(shiftStamps(at("2026-12-17T01:30:00")).idTimestamp, "20261217013000");
  const ids: string[] = [];
  let t = at("2026-12-10T00:00:00");
  for (let i = 0; i < 7 * 24 * 60; i++, t = t.plus({ minutes: 1 })) ids.push(shiftStamps(t).idTimestamp);
  assert.deepEqual([...ids].sort(), ids);
});

test("the reported time is always the real moment, and the shift day keeps the real clock", () => {
  const s = shiftStamps(at("2026-12-18T01:30:00"));
  assert.equal(s.reportedOnObject.toISOString(), "2026-12-17T20:00:00.000Z");
  assert.equal(DateTime.fromJSDate(s.shiftDateObject).setZone("Asia/Kolkata").toFormat("yyyy-LL-dd HH:mm"), "2026-12-17 01:30");
});

test("no two moments of a whole week, taken at every minute, ever give the same number", () => {
  const seen = new Map<string, string>();
  let t = at("2026-12-10T00:00:00");
  for (let i = 0; i < 7 * 24 * 60; i++, t = t.plus({ minutes: 1 })) {
    const id = shiftStamps(t).idTimestamp;
    assert.ok(!seen.has(id), `${id} came from ${seen.get(id)} and from ${t.toISO()}`);
    seen.set(id, t.toISO() as string);
  }
});

test("a shift day holds one whole night: 17th 10 PM to 18th 5:59 AM are all the shift day 17th", () => {
  for (const iso of ["2026-12-17T22:00:00", "2026-12-17T23:59:59", "2026-12-18T00:00:00", "2026-12-18T05:59:59"]) {
    assert.equal(shiftDayOf(at(iso)).toFormat("yyyy-LL-dd"), "2026-12-17", iso);
    assert.equal(shiftOfHour(at(iso).hour), "C", iso);
  }
  assert.equal(shiftDayOf(at("2026-12-18T06:00:00")).toFormat("yyyy-LL-dd"), "2026-12-18");
});

test("the three shifts cover the 24 hours with no gap and no overlap", () => {
  const by: Record<string, number> = { A: 0, B: 0, C: 0 };
  for (let h = 0; h < 24; h++) by[shiftOfHour(h)]++;
  assert.deepEqual(by, { A: 8, B: 8, C: 8 });
  assert.equal(shiftOfHour(6), "A"); assert.equal(shiftOfHour(13), "A"); assert.equal(shiftOfHour(14), "B"); assert.equal(shiftOfHour(21), "B"); assert.equal(shiftOfHour(22), "C"); assert.equal(shiftOfHour(5), "C");
});

test("with a shift chosen the date range is counted on the shift day; without one, on the real day", () => {
  assert.equal(rangeColumn("C", "any"), "incident.shiftDate");
  assert.equal(rangeColumn("c", "All"), "incident.shiftDate");
  assert.equal(rangeColumn("any", "any"), "incident.reportedOn");
  assert.equal(rangeColumn("All", "All"), "incident.reportedOn");
  assert.equal(rangeColumn(undefined, "any"), "incident.reportedOn");
});

test("the range '17 Dec, shift C' on the shift day takes the whole night and nothing from the night before", () => {
  const start = at("2026-12-17T00:00:00").toMillis(), end = at("2026-12-17T23:59:59").toMillis();
  const picked = (iso: string) => { const d = shiftStamps(at(iso)).shiftDateObject.getTime(); return d >= start && d <= end && shiftOfHour(at(iso).hour) === "C"; };
  assert.ok(picked("2026-12-17T22:30:00"));
  assert.ok(picked("2026-12-18T02:00:00"));   // after midnight, still the night of the 17th
  assert.ok(!picked("2026-12-17T02:00:00"));  // the tail of the night of the 16th
  assert.ok(!picked("2026-12-18T22:30:00"));  // the next night
});

test("the clock of the machine does not matter", () => {
  const s = getShiftTimestamps(at("2026-12-18T01:30:00"));
  assert.equal(s.idTimestamp, "20261218013000");
  assert.ok(["A", "B", "C"].includes(getCurrentShift()));
});
