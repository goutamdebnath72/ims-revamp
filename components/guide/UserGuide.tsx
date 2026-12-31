"use client";

// components/guide/UserGuide.tsx
//
// The IMS user guide window (my request, 2026-12-31): the "?" button in the top bar opens it. It only DRAWS the words of lib/guide (six tabs, each a list of sections that open and shut), with a search box that looks in all of them.
// It is built from the shared window of dsp-shared (Dialog: the one dark layer, the page scroll lock, the one close cross) and the shared sliding pill (SlideTrack), so it behaves like every other window of the app. Every size is rem.

import * as React from "react";
import { BookOpenCheck, ChevronDown, Lightbulb, Search, TriangleAlert, X } from "lucide-react";
import SlideTrack from "dsp-shared/SlideTrack";
import { cn } from "dsp-shared/cn";
import { DialogContent, DialogDescription, DialogRoot, DialogTitle } from "@/components/ui";
import { GUIDE_TABS, GUIDE_UPDATED } from "@/lib/guide/guideContent";
import { searchGuide, type GuideBlock, type GuideSection, type GuideTab } from "@/lib/guide/guideTypes";

/** **Words between double stars** are drawn bold. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <strong key={i} className="font-semibold text-ink">{p}</strong> : <React.Fragment key={i}>{p}</React.Fragment>))}
    </>
  );
}

const BODY = "text-[0.875rem] leading-relaxed text-ink-soft";

function Block({ b }: { b: GuideBlock }) {
  switch (b.kind) {
    case "p":
      return <p className={BODY}><Rich text={b.text} /></p>;
    case "h":
      return <p className="pt-1 text-[0.75rem] font-bold uppercase tracking-wide text-ink">{b.text}</p>;
    case "steps":
      return (
        <ol className="space-y-2">
          {b.items.map((t, i) => (
            <li key={i} className={cn(BODY, "flex gap-2.5")}>
              <span className="mt-0.5 grid size-[1.375rem] shrink-0 place-items-center rounded-full bg-primary-600 text-[0.75rem] font-bold text-white" aria-hidden>{i + 1}</span>
              <span className="min-w-0 flex-1"><Rich text={t} /></span>
            </li>
          ))}
        </ol>
      );
    case "list":
      return (
        <ul className="list-disc space-y-1.5 pl-5 marker:text-primary-500">
          {b.items.map((t, i) => <li key={i} className={BODY}><Rich text={t} /></li>)}
        </ul>
      );
    case "tip":
      return (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-[0.8125rem] leading-snug text-ink">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden />
          <span><Rich text={b.text} /></span>
        </p>
      );
    case "warn":
      return (
        <p className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-2 text-[0.8125rem] leading-snug text-ink">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
          <span><Rich text={b.text} /></span>
        </p>
      );
    case "terms":
      return (
        <dl className="divide-y divide-line/60 overflow-hidden rounded-xl border border-line">
          {b.items.map((t, i) => (
            <div key={i} className="grid gap-0.5 px-3 py-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-3">
              <dt className="text-[0.8125rem] font-semibold text-ink">{t.term}</dt>
              <dd className={BODY}><Rich text={t.means} /></dd>
            </div>
          ))}
        </dl>
      );
  }
}

function Section({ s, open, onToggle, tabLabel }: { s: GuideSection; open: boolean; onToggle: () => void; tabLabel?: string }) {
  const panelId = `guide-${s.id}`;
  return (
    <section data-guide-section={s.id} className="overflow-hidden rounded-2xl border border-line bg-card-solid/60">
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-primary-500/8">
        <span className="min-w-0 flex-1">
          {tabLabel && <span className="mb-0.5 block text-[0.6875rem] font-bold uppercase tracking-wide text-primary-600 dark:text-primary-300">{tabLabel}</span>}
          <span className="block font-heading text-[0.9375rem] font-bold leading-snug text-ink">{s.title}</span>
          <span className="block text-[0.8125rem] leading-snug text-ink-soft">{s.summary}</span>
        </span>
        <ChevronDown className={cn("size-5 shrink-0 text-ink-soft transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div id={panelId} className="space-y-3 border-t border-line/60 px-4 py-4">
          {s.blocks.map((b, i) => <Block key={i} b={b} />)}
        </div>
      )}
    </section>
  );
}

export default function UserGuide({ open, onOpenChange, initialTab = "start" }: { open: boolean; onOpenChange: (open: boolean) => void; initialTab?: string }) {
  const [tabId, setTabId] = React.useState(initialTab);
  const [query, setQuery] = React.useState("");
  const [opened, setOpened] = React.useState<Set<string>>(() => new Set());
  const body = React.useRef<HTMLDivElement>(null);

  // Each time the guide opens it starts on the asked tab with an empty search and the first section of that tab open.
  React.useEffect(() => {
    if (!open) return;
    setTabId(initialTab);
    setQuery("");
    setOpened(new Set([`${initialTab}/${GUIDE_TABS.find((t) => t.id === initialTab)?.sections[0]?.id ?? ""}`]));
  }, [open, initialTab]);

  const tab: GuideTab = GUIDE_TABS.find((t) => t.id === tabId) ?? GUIDE_TABS[0];
  const hits = React.useMemo(() => searchGuide(GUIDE_TABS, query), [query]);
  const searching = query.trim().length >= 2;

  const choose = (id: string) => {
    setTabId(id);
    const first = GUIDE_TABS.find((t) => t.id === id)?.sections[0]?.id;
    setOpened((prev) => (first && ![...prev].some((k) => k.startsWith(`${id}/`)) ? new Set(prev).add(`${id}/${first}`) : prev));
    body.current?.scrollTo({ top: 0 });
  };
  const toggle = (key: string) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(52rem,92dvh)] w-[min(54rem,calc(100vw-2rem))] flex-col overflow-hidden p-0 sm:p-0">
        <header className="shrink-0 space-y-3 border-b border-line/60 px-5 pb-3 pt-5 pr-14 sm:px-6 sm:pr-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-500/15 text-primary-700 ring-1 ring-primary-500/35 dark:text-primary-300">
              <BookOpenCheck className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-xl sm:text-2xl">IMS User Guide</DialogTitle>
              <DialogDescription>How to raise an incident, what the quick checks ask, and what happens next.</DialogDescription>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a word: password, CCTV, close, referral…"
              aria-label="Search the guide"
              className="w-full rounded-xl border border-line bg-card-solid/70 py-2 pl-9 pr-9 [&::-webkit-search-cancel-button]:appearance-none text-[0.875rem] text-ink placeholder:text-ink-soft/70 focus:border-primary-500 focus:outline-2 focus:outline-primary-500/30"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear the search" className="dsp-tap absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-ink-soft hover:bg-primary-500/12 hover:text-ink">
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>

          {!searching && (
            <SlideTrack role="tablist" aria-label="Guide pages" className="-mx-1 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-card-solid/60 p-1" pillClassName="rounded-xl bg-primary-600 shadow-sm">
              {GUIDE_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-slide-item
                  role="tab"
                  aria-selected={tabId === t.id}
                  onClick={() => choose(t.id)}
                  className="shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-[0.8125rem] font-semibold text-ink-soft transition-colors hover:text-ink aria-selected:text-white aria-selected:hover:text-white"
                >
                  {t.label}
                </button>
              ))}
            </SlideTrack>
          )}
        </header>

        <div ref={body} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {searching ? (
            hits.length === 0 ? (
              <p className="rounded-xl bg-card-solid/70 p-5 text-center text-[0.875rem] text-ink-soft">
                Nothing in the guide holds all of those words. Try one word, such as <em>password</em> or <em>camera</em>.
              </p>
            ) : (
              <>
                <p className="text-[0.75rem] font-semibold text-ink-soft">{hits.length} {hits.length === 1 ? "part" : "parts"} of the guide hold your words</p>
                {hits.map(({ tab: t, section }) => (
                  <Section key={`${t.id}/${section.id}`} s={section} tabLabel={t.label} open onToggle={() => undefined} />
                ))}
              </>
            )
          ) : (
            <>
              <div className="rounded-xl bg-primary-500/8 px-4 py-3">
                <p className="text-[0.75rem] font-bold uppercase tracking-wide text-primary-700 dark:text-primary-300">{tab.audience}</p>
                <p className="mt-0.5 text-[0.875rem] leading-snug text-ink">{tab.intro}</p>
              </div>
              {tab.sections.map((s) => (
                <Section key={s.id} s={s} open={opened.has(`${tab.id}/${s.id}`)} onToggle={() => toggle(`${tab.id}/${s.id}`)} />
              ))}
            </>
          )}
        </div>

        <footer className="shrink-0 border-t border-line/60 px-5 py-2.5 text-[0.75rem] text-ink-soft sm:px-6">
          This guide was last checked against IMS on <strong className="text-ink">{GUIDE_UPDATED}</strong>. Cannot sign in or IMS itself fails? Ring the C&amp;IT Help Desk, PAX 42046.
        </footer>
      </DialogContent>
    </DialogRoot>
  );
}
