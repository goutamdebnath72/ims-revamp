// components/pax/IntranetLink.tsx
// A link that opens the intranet (the PAX directory is corrected only there), looking like the outline button. The address is made by dsp-shared/paxFix: it carries a question, so the intranet opens its PAX editor by itself (filled in where it can),
// after a sign-in window if the person is not signed in there.
// It opens the intranet BY NAME (window.open(link, INTRANET_WINDOW_NAME)): if a tab of the intranet that belongs to the same group of tabs as this one is open (this tab was opened from it, or opened it before), the browser reuses that tab and brings it to
// the front; otherwise it opens a new tab with that name, and the next click reuses it. No copy of the intranet is left behind. The plain address stays on the link, so a middle click or "open in a new tab" still works.
"use client";

import * as React from "react";
import { ExternalLink } from "lucide-react";
import { INTRANET_WINDOW_NAME, withClickMark } from "dsp-shared/paxFix";
import { cn } from "dsp-shared/cn";

/** The click that opens the intranet by name (see above), for a link or for a whole card. */
export function openIntranetBy(href: string) {
  return (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // the browser's own ways of opening a link are left alone
    e.preventDefault();
    const mark = Math.random().toString(36).slice(2, 10); // one mark per click: the intranet asks the question once per click
    // no "noopener": a tab that is reused by name has to be in this tab's group, and the tab opened here has to join it so that the next click finds it
    const tab = window.open(withClickMark(href, mark), INTRANET_WINDOW_NAME);
    if (tab) tab.focus();
    else window.open(href, "_blank"); // the browser refused the named window: an ordinary new tab
  };
}

export function IntranetLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  const open = openIntranetBy(href);
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={open} className={cn("press inline-flex items-center gap-2 rounded-xl border border-line bg-card-solid/60 px-3.5 py-2 text-sm font-semibold text-ink hover:border-primary-500/40", className)}>
      <ExternalLink className="size-4 shrink-0" aria-hidden />
      {children}
    </a>
  );
}
