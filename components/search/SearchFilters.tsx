"use client";

// components/search/SearchFilters.tsx
//
// THE FILTERS OF THE SEARCH & ARCHIVE PAGE, drawn as a search deck and not as a form of boxes:
//   1. one search bar (an incident number, a name, a ticket number or a P.No: the bar works out which),
//   2. the few-choice filters as chips that are all in sight (status, priority): one press chooses,
//   3. the many-choice filters as pills (period, department, type, category): one press opens the choice.
// A chip, a pill or the period applies AT ONCE; typing applies after a short pause (and Enter or the button apply now). Which filters a role has, and how they depend on each other, is lib/search-rules.ts.
// All sizes are in rem; the rows wrap, so the deck looks the same from a phone to a large monitor.
import * as React from "react";
import { Lock, RotateCcw, Search } from "lucide-react";
import type { DepartmentDTO, IncidentTypeDTO } from "@/lib/types";
import type { SearchCriteria } from "@/context/SearchContext";
import { Button, ChoiceChips, DateRangePicker, Select, ToggleChips, type ChipOption } from "@/components/ui";
import { parsePriorities, togglePriority } from "@/lib/priority-filter";
import { PRIORITY_STYLE } from "@/components/incident";
import { SearchBar } from "./SearchBar";
import {
  CATEGORY_CHOICES, PRIORITY_CHOICES, STATUS_CHOICES, STATUS_DOTS, activeFilters, applyChange, datePresets, fieldsFor, incidentTypeChoices, lockedTypeFor, periodText,
  type Choice,
} from "@/lib/search-rules";
import { citName } from "dsp-shared/citName";

const TYPING_PAUSE_MS = 450;
const asPill = (choices: Choice[]) => choices.map((c) => (c.value === "any" ? { ...c, label: "Any" } : c));

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="w-[4.5rem] shrink-0 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-ink-soft">{label}</span>
      {children}
    </div>
  );
}

export interface SearchFiltersProps {
  role?: string | null;
  criteria: SearchCriteria;
  /** The form changed (nothing is searched yet). */
  onCriteriaChange: (criteria: SearchCriteria) => void;
  /** Search with these criteria: `auto` is true for a search made by a chip or by typing (no scrolling, no history step), false for Enter and the button. */
  onApply: (criteria: SearchCriteria, auto: boolean) => void;
  onClear: () => void;
  hasSearched: boolean;
  isLoading: boolean;
  incidentTypes: IncidentTypeDTO[];
  departments: DepartmentDTO[];
  isSystemViewLocked: boolean;
}

export function SearchFilters({ role, criteria, onCriteriaChange, onApply, onClear, hasSearched, isLoading, incidentTypes, departments, isSystemViewLocked }: SearchFiltersProps) {
  const fields = fieldsFor(role);
  const locked = lockedTypeFor(role);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  /** A filter that is not typed: change it and search at once (but the first search is not made by an empty form). */
  const choose = (next: SearchCriteria) => {
    if (timer.current) clearTimeout(timer.current);
    onCriteriaChange(next);
    if (hasSearched || activeFilters(next, role).length > 0) onApply(next, true);
  };
  const set = (name: keyof SearchCriteria, value: string) => choose(applyChange(criteria, name, value, isSystemViewLocked));

  /** The text of the bar: apply after a pause, and not for a single letter. */
  const typed = (next: SearchCriteria) => {
    onCriteriaChange(next);
    if (timer.current) clearTimeout(timer.current);
    const text = (next.incidentId || next.requestor).trim();
    if (text.length === 1) return;
    if (!hasSearched && text.length === 0 && activeFilters(next, role).length === 0) return;
    timer.current = setTimeout(() => onApply(next, true), TYPING_PAUSE_MS);
  };

  const typeChoices = React.useMemo(() => asPill(incidentTypeChoices(incidentTypes, role, criteria.category, isSystemViewLocked)), [incidentTypes, role, criteria.category, isSystemViewLocked]);
  const deptChoices = React.useMemo(() => asPill([{ value: "any", label: "Any" }, ...departments.map((d) => ({ value: d.name, label: citName(d.name) }))]), [departments]);
  const presets = React.useMemo(() => datePresets(), []);
  const range = criteria.dateRange;
  const hasRange = Boolean(range.start || range.end);
  const categoryLocked = isSystemViewLocked || Boolean(criteria.incidentType && criteria.incidentType.toLowerCase() !== "any");
  const anyOn = activeFilters(criteria, role).length > 0;

  const statusOptions: ChipOption[] = STATUS_CHOICES.map((c) => ({ value: c.value, label: c.value === "any" ? "All" : c.value === "open" ? "Open" : c.label, dot: STATUS_DOTS[c.value] }));
  const priorityOptions: ChipOption[] = PRIORITY_CHOICES.filter((c) => c.value !== "any").reverse().map((c) => ({ value: c.value, label: c.label, dot: PRIORITY_STYLE[c.value as "high" | "medium" | "low"].dot }));

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (timer.current) clearTimeout(timer.current); onApply(criteria, false); }}
      noValidate
      role="search"
      aria-label="Search incidents"
      className="glass rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <SearchBar criteria={criteria} canSearchRequestor={fields.requestor} onChange={typed} className="min-w-0 flex-1 basis-[18rem]" />
        <Button type="submit" variant="primary" size="lg" loading={isLoading} className="h-14 min-w-[8.5rem] max-sm:w-full">
          {!isLoading && <Search className="size-4" />}
          Search
        </Button>
      </div>
      <p className="mt-2 px-1 text-xs text-ink-soft">
        {fields.requestor ? "Type an incident number, a name, a ticket number or a P.No: the bar works out which. Filters below apply as you press them." : "Type an incident number. Filters below apply as you press them."}
      </p>

      <div className="mt-5 space-y-3.5">
        <Row label="Status"><ChoiceChips label="Status" value={criteria.status} options={statusOptions} onChange={(v) => set("status", v)} /></Row>
        {fields.priority && <Row label="Priority"><ToggleChips label="Priority (any number)" values={parsePriorities(criteria.priority)} options={priorityOptions} onToggle={(v) => set("priority", togglePriority(criteria.priority, v))} /></Row>}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-line pt-5">
        {fields.dates && (
          <DateRangePicker
            label="Period"
            value={range}
            presets={presets}
            text={hasRange ? periodText(range) : "Any time"}
            onChange={(v) => choose({ ...criteria, dateRange: v })}
          />
        )}
        {fields.department && <Select variant="pill" prefix="Department" label="Department" value={criteria.department} onValueChange={(v) => set("department", v)} options={deptChoices} highlighted={criteria.department !== "any"} />}
        {fields.incidentType === "locked" ? (
          <span className="inline-flex h-11 items-center gap-2 rounded-2xl border border-line bg-card-solid/40 px-3.5 text-sm font-semibold text-ink-soft" title="Fixed for your role">
            <Lock className="size-4" aria-hidden /><span className="font-medium">Type · </span>{locked}
          </span>
        ) : (
          <Select variant="pill" prefix="Type" label="Incident type" value={criteria.incidentType || "any"} onValueChange={(v) => set("incidentType", v)} options={typeChoices} highlighted={Boolean(criteria.incidentType) && criteria.incidentType !== "any"} />
        )}
        {fields.category && <Select variant="pill" prefix="Category" label="Category" value={criteria.category} onValueChange={(v) => set("category", v)} options={asPill(CATEGORY_CHOICES)} disabled={categoryLocked} highlighted={criteria.category !== "any"} />}
        <Button variant="ghost" size="sm" onClick={onClear} disabled={isLoading || (!anyOn && !hasSearched)} className="ml-auto">
          <RotateCcw className="size-4" />
          Clear all
        </Button>
      </div>
    </form>
  );
}
