// lib/results-view.test.ts
// The result views' rules (lib/results-view.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import { DEFAULT_RESULT_VIEW, groupByDay, parseResultView } from "./results-view";

const NOW = DateTime.fromISO("2026-12-08T10:00:00", { zone: "Asia/Kolkata" });
const row = (id: string, iso: string) => ({ id, reportedOn: iso });

test("a stored choice is read safely: a known view stays, anything else is the default (the table)", () => {
  assert.equal(DEFAULT_RESULT_VIEW, "table");
  assert.equal(parseResultView("timeline"), "timeline");
  assert.equal(parseResultView("table"), "table");
  for (const v of ["kanban", "", null, undefined, 3]) assert.equal(parseResultView(v), "table", String(v));
});

test("day groups: Today, Yesterday, then the weekday; the order of the list is kept", () => {
  const g = groupByDay([row("a", "2026-12-08T09:00:00+05:30"), row("b", "2026-12-08T01:00:00+05:30"), row("c", "2026-12-07T23:30:00+05:30"), row("d", "2026-12-03T12:00:00+05:30")], NOW);
  assert.deepEqual(g.map((x) => [x.label, x.items.map((i) => i.id)]), [["Today", ["a", "b"]], ["Yesterday", ["c"]], ["Thursday", ["d"]]]);
  assert.equal(g[0].date, "Tue, 8 Dec 2026");
  assert.equal(g[2].date, "3 Dec 2026", "the weekday is not said twice");
});

test("day groups use Indian time: 23:30 UTC is already the next day in India", () => {
  const g = groupByDay([row("x", "2026-12-07T20:00:00Z")], NOW); // 01:30 on 8 Dec, India
  assert.equal(g[0].label, "Today");
});

test("day groups: an empty list gives none, a bad date gets a group of its own", () => {
  assert.deepEqual(groupByDay([], NOW), []);
  assert.equal(groupByDay([row("z", "garbage")], NOW)[0].label, "Date unknown");
});

test("day groups: the same day twice, not side by side, makes two groups (the list's order is never changed)", () => {
  const g = groupByDay([row("a", "2026-12-08T09:00:00+05:30"), row("b", "2026-12-07T09:00:00+05:30"), row("c", "2026-12-08T08:00:00+05:30")], NOW);
  assert.equal(g.length, 3);
});
