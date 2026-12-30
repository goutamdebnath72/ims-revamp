"use client";

// components/search/SearchBar.tsx
//
// THE ONE SEARCH BAR. A person types an incident number, a name, a ticket number or a SAIL P.No and the bar works out which it is (lib/search-rules.ts, classifyQuery); a small switch inside the bar says what it decided and lets the person overrule it.
// The text belongs to the bar while the person is typing (the address can come back a moment later with an older text, and must not eat letters); when the criteria are changed from outside (Clear, a chip, a quick start) the bar follows them.
import * as React from "react";
import { ArrowLeftRight, Search, X } from "lucide-react";
import type { SearchCriteria } from "@/context/SearchContext";
import { classifyQuery, criteriaWithQuery, queryFromCriteria, type QueryField } from "@/lib/search-rules";
import { cn } from "dsp-shared/cn";

const WHAT: Record<QueryField, string> = { incidentId: "Incident no.", requestor: "Requestor" };

export function SearchBar({ criteria, canSearchRequestor, onChange, className }: { criteria: SearchCriteria; canSearchRequestor: boolean; /** every keystroke: the criteria the text makes */ onChange: (next: SearchCriteria) => void; className?: string }) {
  const [text, setText] = React.useState(() => queryFromCriteria(criteria).text);
  const [override, setOverride] = React.useState<QueryField | null>(() => {
    const q = queryFromCriteria(criteria);
    return q.text && classifyQuery(q.text, canSearchRequestor) !== q.field ? q.field : null;
  });
  const focused = React.useRef(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const field: QueryField = canSearchRequestor ? override ?? classifyQuery(text, true) : "incidentId";

  // criteria that changed from outside: follow them (but never while the person is typing here)
  React.useEffect(() => {
    if (focused.current) return;
    const q = queryFromCriteria(criteria);
    if (q.text.trim() !== text.trim()) {
      setText(q.text);
      setOverride(q.text && classifyQuery(q.text, canSearchRequestor) !== q.field ? q.field : null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the criteria's own text decides; `text` is what we compare with
  }, [criteria.incidentId, criteria.requestor]);

  const emit = (t: string, f: QueryField) => onChange(criteriaWithQuery(criteria, t, f));
  const other: QueryField = field === "incidentId" ? "requestor" : "incidentId";

  return (
    <div className={cn("field flex h-14 items-center gap-3 rounded-2xl pl-4 pr-2", className)}>
      <Search className="size-5 shrink-0 text-primary-600 dark:text-primary-300" aria-hidden />
      <input
        ref={inputRef}
        type="search"
        name="q"
        value={text}
        autoComplete="off"
        spellCheck={false}
        aria-label={canSearchRequestor ? "Search by incident number, name, ticket number or SAIL P.No" : "Search by incident number"}
        placeholder={canSearchRequestor ? "Incident no., name or ticket no" : "Incident number"}
        onFocus={() => { focused.current = true; }}
        onBlur={() => { focused.current = false; }}
        onChange={(e) => {
          const t = e.target.value;
          setText(t);
          const f = canSearchRequestor ? override ?? classifyQuery(t, true) : "incidentId";
          emit(t, f);
        }}
        className="min-w-0 flex-1 bg-transparent py-3 text-base text-ink outline-none placeholder:text-ink-soft/70 [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button type="button" aria-label="Clear the search text" onClick={() => { setText(""); setOverride(null); emit("", field); inputRef.current?.focus(); }} className="dsp-tap grid size-8 shrink-0 cursor-pointer place-items-center rounded-xl text-ink-soft transition hover:bg-primary-500/12 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500">
          <X className="size-4" />
        </button>
      )}
      {canSearchRequestor && text.trim() && (
        <button
          type="button"
          onClick={() => { setOverride(other); emit(text, other); }}
          aria-label={`Searching by ${WHAT[field]}. Press to search by ${WHAT[other]} instead.`}
          title={`Searching by ${WHAT[field]}. Press to switch to ${WHAT[other]}.`}
          className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-primary-500/35 bg-primary-500/10 px-2.5 py-1.5 text-xs font-bold text-primary-800 transition hover:bg-primary-500/20 focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-200"
        >
          {WHAT[field]}
          <ArrowLeftRight className="size-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}
