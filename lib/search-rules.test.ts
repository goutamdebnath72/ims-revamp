// lib/search-rules.test.ts
// The rules of the Search & Archive page (lib/search-rules.ts): who sees which boxes, the quick date ranges, and the list of filters that are on.
import test from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import type { SearchCriteria } from "../context/SearchContext";
import { activeFilters, activePreset, criteriaToSend, datePresets, fieldsFor, lockedTypeFor, periodText, quickStarts, incidentTypeChoices, applyChange, classifyQuery, criteriaWithQuery, queryFromCriteria } from "./search-rules";

const blank = (): SearchCriteria => ({ incidentId: "", requestor: "", status: "any", priority: "any", incidentType: "any", category: "any", shift: "any", department: "any", dateRange: { start: null, end: null } });
const NOW = DateTime.fromISO("2026-12-07T10:00:00", { zone: "Asia/Kolkata" });

test("a role bound to one kind of incident is bound to it, others are not", () => {
  assert.equal(lockedTypeFor("network_amc"), "NETWORK");
  assert.equal(lockedTypeFor("telecom_user"), "NETWORK");
  assert.equal(lockedTypeFor("etl"), "PC & PERIPHERALS", "the server forces this type for the ETL team; the old form wrongly showed NETWORK");
  assert.equal(lockedTypeFor("biometric_amc"), "BIOMETRIC");
  for (const r of ["admin", "sys_admin", "standard", undefined]) assert.equal(lockedTypeFor(r), null);
});

test("who sees which boxes (the same as the old form)", () => {
  assert.deepEqual(fieldsFor("standard"), { requestor: false, department: false, incidentType: "select", priority: true, category: false, dates: false });
  assert.deepEqual(fieldsFor("admin"), { requestor: true, department: true, incidentType: "select", priority: true, category: false, dates: true });
  assert.equal(fieldsFor("sys_admin").category, true);
  for (const r of ["network_amc", "telecom_user", "etl", "biometric_amc"]) {
    assert.deepEqual(fieldsFor(r), { requestor: true, department: true, incidentType: "locked", priority: false, category: false, dates: true });
  }
});

test("a bound role always searches its own type, whatever the form held", () => {
  const c = { ...blank(), incidentType: "sap" };
  assert.equal(criteriaToSend(c, "biometric_amc").incidentType, "BIOMETRIC");
  assert.equal(criteriaToSend(c, "etl").incidentType, "PC & PERIPHERALS");
  assert.equal(criteriaToSend(c, "admin").incidentType, "sap");
  assert.equal(c.incidentType, "sap", "the form's own criteria are not changed");
});

test("quick ranges end today and start 0, 6 and 29 days back, in Indian time", () => {
  const p = datePresets(NOW);
  assert.deepEqual(p.map((x) => x.key), ["today", "week", "month"]);
  assert.deepEqual(p.map((x) => x.start.toISODate()), ["2026-12-07", "2026-12-01", "2026-11-08"]);
  assert.ok(p.every((x) => x.end.toISODate() === "2026-12-07"));
});

test("a range is recognised as a quick range only when both dates match exactly", () => {
  const [today, week] = datePresets(NOW);
  assert.equal(activePreset({ start: today.start, end: today.end }, NOW), "today");
  assert.equal(activePreset({ start: week.start, end: week.end }, NOW), "week");
  assert.equal(activePreset({ start: week.start, end: null }, NOW), null);
  assert.equal(activePreset({ start: week.start.plus({ days: 1 }), end: week.end }, NOW), null);
});

test("the period in words", () => {
  const d = (s: string) => DateTime.fromISO(s, { zone: "Asia/Kolkata" });
  assert.equal(periodText({ start: null, end: null }, NOW), "All time");
  assert.equal(periodText({ start: d("2026-12-07"), end: d("2026-12-07") }, NOW), "Today");
  assert.equal(periodText({ start: d("2026-12-03"), end: d("2026-12-03") }, NOW), "3 Dec 2026");
  assert.equal(periodText({ start: d("2026-12-01"), end: d("2026-12-05") }, NOW), "1 Dec – 5 Dec 2026");
  assert.equal(periodText({ start: d("2026-12-01"), end: null }, NOW), "From 1 Dec 2026");
  assert.equal(periodText({ start: null, end: d("2026-12-05") }, NOW), "Up to 5 Dec 2026");
});

test("active filters: only what is set, in the form's order, each with the criteria that remove it", () => {
  const c: SearchCriteria = { ...blank(), status: "resolved", priority: "high", requestor: " Anwar " };
  const list = activeFilters(c, "admin");
  assert.deepEqual(list.map((f) => [f.key, f.value]), [["requestor", "Anwar"], ["status", "Resolved"], ["priority", "High"]]);
  const noStatus = list.find((f) => f.key === "status")!.without;
  assert.equal(noStatus.status, "any");
  assert.equal(noStatus.priority, "high", "the others stay");
  assert.equal(c.status, "resolved", "the criteria themselves are not changed");
});

test("active filters: a box the role does not see is never listed, and a bound role's own type is not a choice of its own", () => {
  const c: SearchCriteria = { ...blank(), requestor: "x", priority: "high", incidentType: "NETWORK" };
  assert.deepEqual(activeFilters(c, "standard").map((f) => f.key), ["incidentType", "priority"]);
  assert.deepEqual(activeFilters(c, "etl").map((f) => f.key), ["requestor"]);
});

test("active filters: removing the type also clears the category it implied, for the one role that has both", () => {
  const c: SearchCriteria = { ...blank(), incidentType: "sap functional", category: "system" };
  const t = activeFilters(c, "sys_admin").find((f) => f.key === "incidentType")!;
  assert.equal(t.without.incidentType, "any");
  assert.equal(t.without.category, "any");
});

test("active filters: a date range is one filter, whichever ends are set", () => {
  const start = DateTime.fromISO("2026-12-01", { zone: "Asia/Kolkata" });
  const f = activeFilters({ ...blank(), dateRange: { start, end: null } }, "admin");
  assert.deepEqual(f.map((x) => x.key), ["dateRange"]);
  assert.deepEqual(f[0].without.dateRange, { start: null, end: null });
  assert.deepEqual(activeFilters({ ...blank(), dateRange: { start, end: null } }, "standard"), [], "a role without dates never lists one");
});

test("quick starts: dates for the roles that have dates, status only for the others, and the blank form is never changed", () => {
  const b = blank();
  const admin = quickStarts(b, "admin", NOW);
  assert.deepEqual(admin.map((q) => q.key), ["today", "week", "open"]);
  assert.equal(admin[0].criteria.dateRange.start?.toISODate(), "2026-12-07");
  assert.equal(admin[2].criteria.status, "open");
  const std = quickStarts(b, "standard", NOW);
  assert.deepEqual(std.map((q) => q.criteria.status), ["open", "resolved", "closed"]);
  assert.ok(std.every((q) => !q.criteria.dateRange.start), "no date box, so no date in a standard user's quick start");
  assert.equal(b.status, "any");
});

const TYPES = [{ name: "NETWORK" }, { name: "SAP FUNCTIONAL - FI" }, { name: "BIOMETRIC" }];

test("incident type choices: an admin never sees system types; a locked system view only system types; a system admin follows the category", () => {
  const names = (c: { label: string }[]) => c.map((x) => x.label);
  assert.deepEqual(names(incidentTypeChoices(TYPES, "admin", "any", false)), ["Any type", "NETWORK", "BIOMETRIC"]);
  assert.deepEqual(names(incidentTypeChoices(TYPES, "sys_admin", "any", true)), ["Any type", "SAP FUNCTIONAL - FI"]);
  assert.deepEqual(names(incidentTypeChoices(TYPES, "sys_admin", "system", false)), ["Any type", "SAP FUNCTIONAL - FI"]);
  assert.deepEqual(names(incidentTypeChoices(TYPES, "sys_admin", "general", false)), ["Any type", "NETWORK", "BIOMETRIC"]);
  assert.deepEqual(names(incidentTypeChoices(TYPES, "standard", "any", false)), ["Any type", "NETWORK", "SAP FUNCTIONAL - FI", "BIOMETRIC"]);
  assert.equal(incidentTypeChoices(TYPES, "admin", "any", false)[1].value, "network", "values are lower case");
});

test("a changed box: a new category forgets the type; a chosen type sets its category; a locked system view keeps its category", () => {
  const c = { ...blank(), category: "system", incidentType: "sap functional - fi" };
  assert.equal(applyChange(c, "category", "general", false).incidentType, "any");
  assert.equal(applyChange(blank(), "incidentType", "sap functional - fi", false).category, "system");
  assert.equal(applyChange(blank(), "incidentType", "network", false).category, "general");
  assert.equal(applyChange(c, "incidentType", "any", false).category, "any");
  assert.equal(applyChange(c, "incidentType", "any", true).category, "system");
  assert.equal(applyChange(c, "category", "general", true), c, "the locked view refuses a new category");
  assert.equal(applyChange(blank(), "status", "open", false).status, "open");
});

test("the search bar: incident numbers go to the incident box, names, ticket numbers, P.Nos and CUG numbers to the requestor", () => {
  for (const q of ["20250915101709-E6BD", "20250915101709", "2025", "2025-09", "2026-12-07-FA0", "123", "1234567"]) assert.equal(classifyQuery(q, true), "incidentId", q);
  for (const q of ["Anwar", "mohd anwar ullah", "498301", "D000896", "9434791234", "A", "e6bd"]) assert.equal(classifyQuery(q, true), "requestor", q);
});

test("the search bar: a role without the requestor box always searches incident numbers", () => {
  for (const q of ["Anwar", "498301", "20250915101709-E6BD"]) assert.equal(classifyQuery(q, false), "incidentId", q);
});

test("the search bar: the text goes to one field and the other is emptied; criteria from outside come back as text", () => {
  const c = { ...blank(), incidentId: "OLD", requestor: "OLD2", status: "open" };
  const r = criteriaWithQuery(c, "  Anwar ", "requestor");
  assert.equal(r.requestor, "Anwar"); assert.equal(r.incidentId, ""); assert.equal(r.status, "open");
  assert.deepEqual(queryFromCriteria({ ...blank(), incidentId: "FA0" }), { text: "FA0", field: "incidentId" });
  assert.deepEqual(queryFromCriteria({ ...blank(), requestor: "Anwar" }), { text: "Anwar", field: "requestor" });
  assert.deepEqual(queryFromCriteria(blank()), { text: "", field: "requestor" });
});
