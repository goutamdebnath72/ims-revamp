// lib/search-rules.ts
//
// THE RULES OF THE SEARCH & ARCHIVE PAGE, with nothing of any screen in it (tested by lib/search-rules.test.ts):
//   * which boxes of the form each role sees, and which incident type a role is bound to
//   * the fixed choices (status, priority, category) and the quick date ranges
//   * the plain-words list of what a search is filtered by, for the chips above the results (each with the change that removes it)
// The page, the form and the chips only draw what these functions say, so a rule is changed in one place.

import type { DateTime } from "luxon";
import { DateTime as LuxonDateTime } from "luxon";
import type { SearchCriteria } from "@/context/SearchContext";
import { isSystemIncident } from "@/lib/incident-helpers";
import { incidentTypeLabel } from "@/lib/list-options";
import { parsePriorities } from "@/lib/priority-filter";
import { INCIDENT_TYPES } from "@/lib/constants";
import { citName } from "dsp-shared/citName";

export const SEARCH_ZONE = "Asia/Kolkata";

export interface Choice { value: string; label: string }

/** The values are what the address and the API carry (lower case); the labels are what a person reads. */
export const STATUS_CHOICES: Choice[] = [
  { value: "any", label: "Any status" },
  { value: "new", label: "New" },
  { value: "processed", label: "Processed" },
  { value: "open", label: "Open (not yet resolved)" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];
export const PRIORITY_CHOICES: Choice[] = [
  { value: "any", label: "Any priority" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];
export const CATEGORY_CHOICES: Choice[] = [
  { value: "any", label: "Any category" },
  { value: "system", label: "System" },
  { value: "general", label: "General" },
];

// ---------------------------------------------------------------- who sees which boxes

export interface SearchFields {
  requestor: boolean;
  department: boolean;
  /** "select": the person picks; "locked": the role's own type, shown but not changeable; "none" is never used (every role has the type box). */
  incidentType: "select" | "locked";
  priority: boolean;
  category: boolean;
  dates: boolean;
}

/** The incident type a role is bound to (the vendors and the two teams only ever look at their own kind of incident), or null. */
export function lockedTypeFor(role?: string | null): string | null {
  if (role === "network_amc" || role === "telecom_user") return INCIDENT_TYPES.NETWORK;
  if (role === "etl") return INCIDENT_TYPES.PC_PERIPHERALS; // the server forces this type for the ETL team (the old form wrongly said NETWORK)
  if (role === "biometric_amc") return INCIDENT_TYPES.BAMS;
  return null;
}

export function fieldsFor(role?: string | null): SearchFields {
  const locked = lockedTypeFor(role) !== null;
  if (locked) return { requestor: true, department: true, incidentType: "locked", priority: false, category: false, dates: true };
  if (role === "admin" || role === "sys_admin") return { requestor: true, department: true, incidentType: "select", priority: true, category: role === "sys_admin", dates: true };
  return { requestor: false, department: false, incidentType: "select", priority: true, category: false, dates: false };
}

/** What the criteria become when the form is sent: a bound role always searches its own type. */
export function criteriaToSend(criteria: SearchCriteria, role?: string | null): SearchCriteria {
  const locked = lockedTypeFor(role);
  return locked ? { ...criteria, incidentType: locked } : { ...criteria };
}

// ---------------------------------------------------------------- quick date ranges

export type PresetKey = "today" | "week" | "month";
export interface Preset { key: PresetKey; label: string; start: DateTime; end: DateTime }

/** The quick ranges, counted back from `now` in Indian time. The end is the day itself (the search adds the end of that day). */
export function datePresets(now: DateTime = LuxonDateTime.now()): Preset[] {
  const today = now.setZone(SEARCH_ZONE).startOf("day");
  return [
    { key: "today", label: "Today", start: today, end: today },
    { key: "week", label: "Last 7 days", start: today.minus({ days: 6 }), end: today },
    { key: "month", label: "Last 30 days", start: today.minus({ days: 29 }), end: today },
  ];
}

/** Which quick range the two dates are exactly, or null. */
export function activePreset(range: SearchCriteria["dateRange"], now: DateTime = LuxonDateTime.now()): PresetKey | null {
  if (!range.start || !range.end) return null;
  const s = range.start.setZone(SEARCH_ZONE).toISODate();
  const e = range.end.setZone(SEARCH_ZONE).toISODate();
  const hit = datePresets(now).find((p) => p.start.toISODate() === s && p.end.toISODate() === e);
  return hit ? hit.key : null;
}

/** The period in words: "Today", "12 Jan 2026", "5 Jan – 12 Jan 2026" or "All time" (the server limits nothing when no date is given; the old page's tooltip claimed a 30-day default that the server never applied). */
export function periodText(range: SearchCriteria["dateRange"], now: DateTime = LuxonDateTime.now()): string {
  const { start, end } = range;
  if (!start && !end) return "All time";
  const preset = activePreset(range, now);
  if (preset === "today") return "Today";
  const s = start?.setZone(SEARCH_ZONE);
  const e = end?.setZone(SEARCH_ZONE);
  if (s && e) return s.toISODate() === e.toISODate() ? s.toFormat("d MMM yyyy") : `${s.toFormat("d MMM")} – ${e.toFormat("d MMM yyyy")}`;
  if (s) return `From ${s.toFormat("d MMM yyyy")}`;
  return `Up to ${e!.toFormat("d MMM yyyy")}`;
}

// ---------------------------------------------------------------- what the search is filtered by

export type FilterKey = keyof SearchCriteria;
export interface ActiveFilter {
  key: FilterKey;
  /** "Status", "Priority" ... */
  label: string;
  /** "Resolved", "High" ... */
  value: string;
  /** The criteria with just this filter taken out. */
  without: SearchCriteria;
}

const isSet = (v: string) => v.trim() !== "" && v.trim().toLowerCase() !== "any";
const pretty = (choices: Choice[], v: string) => choices.find((c) => c.value === v.toLowerCase())?.label ?? v;
const EMPTY_RANGE = { start: null, end: null } as SearchCriteria["dateRange"];

/** The filters that are on, in the order the form shows them. A bound role's own incident type is not listed (nobody chose it). */
export function activeFilters(criteria: SearchCriteria, role?: string | null): ActiveFilter[] {
  const fields = fieldsFor(role);
  const out: ActiveFilter[] = [];
  const add = (key: FilterKey, label: string, value: string, without: SearchCriteria) => out.push({ key, label, value, without });
  if (isSet(criteria.incidentId)) add("incidentId", "Incident", criteria.incidentId.trim(), { ...criteria, incidentId: "" });
  if (fields.requestor && isSet(criteria.requestor)) add("requestor", "Requestor", criteria.requestor.trim(), { ...criteria, requestor: "" });
  if (fields.department && isSet(criteria.department)) add("department", "Department", citName(criteria.department), { ...criteria, department: "any" });
  if (fields.incidentType === "select" && isSet(criteria.incidentType)) add("incidentType", "Type", criteria.incidentType.toUpperCase(), { ...criteria, incidentType: "any", category: fields.category ? "any" : criteria.category });
  if (isSet(criteria.status)) add("status", "Status", pretty(STATUS_CHOICES, criteria.status), { ...criteria, status: "any" });
  if (fields.priority && parsePriorities(criteria.priority).length > 0) add("priority", "Priority", parsePriorities(criteria.priority).map((p) => pretty(PRIORITY_CHOICES, p)).join(", "), { ...criteria, priority: "any" });
  if (fields.category && isSet(criteria.category)) add("category", "Category", pretty(CATEGORY_CHOICES, criteria.category), { ...criteria, category: "any" });
  if (fields.dates && (criteria.dateRange.start || criteria.dateRange.end)) add("dateRange", "Period", periodText(criteria.dateRange), { ...criteria, dateRange: EMPTY_RANGE });
  return out;
}

// ---------------------------------------------------------------- one-click first searches (the page before any search)

export interface QuickStart { key: string; label: string; hint: string; criteria: SearchCriteria }

/** The searches offered on the empty page: what people most often want first. The date-based ones only for roles that have dates. */
export function quickStarts(blank: SearchCriteria, role?: string | null, now: DateTime = LuxonDateTime.now()): QuickStart[] {
  const open: QuickStart = { key: "open", label: "Open incidents", hint: "Not yet resolved", criteria: { ...blank, status: "open" } };
  if (!fieldsFor(role).dates) {
    return [
      open,
      { key: "resolved", label: "Resolved", hint: "Waiting to be closed", criteria: { ...blank, status: "resolved" } },
      { key: "closed", label: "Closed", hint: "The archive", criteria: { ...blank, status: "closed" } },
    ];
  }
  const [today, week] = datePresets(now);
  return [
    { key: "today", label: "Today's incidents", hint: today.start.toFormat("d MMM yyyy"), criteria: { ...blank, dateRange: { start: today.start, end: today.end } } },
    { key: "week", label: "Last 7 days", hint: `${week.start.toFormat("d MMM")} – ${week.end.toFormat("d MMM")}`, criteria: { ...blank, dateRange: { start: week.start, end: week.end } } },
    open,
  ];
}

// ---------------------------------------------------------------- the incident type box, and how the boxes depend on each other

/**
 * The types the "Incident Type" box offers: an admin never sees the system (SAP) types; a system view locked by the address only the system types; a system admin follows the category box.
 * Values are lower case (what the address carries), labels as stored.
 */
export function incidentTypeChoices(types: Array<{ name: string }>, role: string | null | undefined, category: string, systemViewLocked: boolean): Choice[] {
  let list = [...types];
  const system = (name: string) => isSystemIncident({ incidentType: name });
  if (role === "admin") list = list.filter((t) => !system(t.name));
  if (systemViewLocked) list = list.filter((t) => system(t.name));
  else if (role === "sys_admin") {
    const c = category.toLowerCase();
    if (c === "system") list = list.filter((t) => system(t.name));
    else if (c === "general") list = list.filter((t) => !system(t.name));
  }
  return [{ value: "any", label: "Any type" }, ...list.map((t) => ({ value: t.name.toLowerCase(), label: incidentTypeLabel(t.name) }))];
}

/** One box of the form changed: the new criteria, with the two rules that tie the boxes together (a new category forgets the type; a chosen type sets its category). */
export function applyChange(criteria: SearchCriteria, name: keyof SearchCriteria, value: string, systemViewLocked: boolean): SearchCriteria {
  if (name === "category" && systemViewLocked) return criteria;
  const next = { ...criteria, [name]: value } as SearchCriteria;
  if (name === "category") next.incidentType = "any";
  if (name === "incidentType") {
    if (!value || value.toLowerCase() === "any") {
      if (!systemViewLocked) next.category = "any";
    } else {
      next.category = isSystemIncident({ incidentType: value }) ? "system" : "general";
    }
  }
  return next;
}

// ---------------------------------------------------------------- the one search bar: what was typed is an incident number or a requestor

export type QueryField = "incidentId" | "requestor";

/**
 * Decides where the text of the search bar goes. An incident number is a date and time followed by four letters/digits (20250915101709-E6BD), so: a "-" in it, or digits only
 * and not as long as a ticket number (6) or a mobile / CUG number (10), is an incident number; anything else (a name, a ticket number, a SAIL P.No such as D000896, a CUG number) is a requestor.
 * A role without the requestor box (the standard user) always searches incident numbers. The person can overrule this with the switch in the bar.
 */
export function classifyQuery(text: string, canSearchRequestor: boolean): QueryField {
  const t = text.trim();
  if (!canSearchRequestor) return "incidentId";
  if (t.includes("-")) return "incidentId";
  if (/^\d+$/.test(t) && t.length !== 6 && t.length !== 10) return "incidentId";
  return "requestor";
}

/** The criteria that a text in the bar makes: the text in the one field, the other field emptied. */
export function criteriaWithQuery(criteria: SearchCriteria, text: string, field: QueryField): SearchCriteria {
  const t = text.trim();
  return { ...criteria, incidentId: field === "incidentId" ? t : "", requestor: field === "requestor" ? t : "" };
}

/** What the bar shows for criteria that came from outside (the address, a chip, Clear): the incident number if there is one, else the requestor. */
export function queryFromCriteria(criteria: SearchCriteria): { text: string; field: QueryField } {
  if (criteria.incidentId.trim()) return { text: criteria.incidentId, field: "incidentId" };
  return { text: criteria.requestor, field: "requestor" };
}

export const STATUS_DOTS: Record<string, string> = {
  any: "bg-slate-400", new: "bg-sky-500", processed: "bg-primary-500", open: "bg-amber-500", resolved: "bg-emerald-500", closed: "bg-slate-500",
};
