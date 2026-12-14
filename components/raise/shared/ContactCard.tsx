// components/raise/shared/ContactCard.tsx
//
// THE PERSON TO RING, made impossible to miss (the owner, 2026-12-13: "the name and mobile number must stand out"): a panel in the accent colour (components/ui/accent.ts, shared with the download buttons) with the NAME large and bold (with the designation the database has today, dsp-shared/designation (src/designation.ts)), the department under it, and the MOBILE NUMBER very large in a tappable button (tel: link, so a phone dials it).
// Used where a person must call somebody instead of raising an incident (EPMS password). The words and numbers come from the caller; nothing about any person is written here.

import * as React from "react";
import { PhoneCall, UserRound } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { ACCENT_BADGE, ACCENT_BUTTON, ACCENT_PANEL, ACCENT_PANEL_HEAD, ACCENT_TEXT } from "@/components/ui/accent";
import { officerDesignation } from "dsp-shared/designation";

export interface ContactCardProps {
  /** A short line above the name, e.g. "Call this executive". */
  label: string;
  name: string;
  /** What the database has today; a pay grade or "N/A" shows nothing (dsp-shared/designation (src/designation.ts)). */
  designation?: string | null;
  department?: string | null;
  /** The number to ring, digits only. */
  mobile: string;
  /** What kind of number it is, e.g. "CUG mobile". */
  mobileKind: string;
  id?: string;
}

export function ContactCard({ label, name, designation, department, mobile, mobileKind, id }: ContactCardProps) {
  const d = officerDesignation(designation);
  return (
    <div id={id} className={cn("mt-2.5 overflow-hidden rounded-2xl", ACCENT_PANEL)}>
      <p className={cn("px-4 py-1.5 text-[0.6875rem] font-extrabold uppercase tracking-[0.14em]", ACCENT_PANEL_HEAD)}>{label}</p>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn("grid size-12 shrink-0 place-items-center rounded-full shadow-[0_0.25rem_0.75rem_-0.25rem_rgb(148_74_16/0.9)]", ACCENT_BADGE)}>
            <UserRound className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[1.25rem] font-extrabold leading-tight text-ink">
              {name}
              {d && <span className={ACCENT_TEXT}>, {d}</span>}
            </p>
            {department && <p className="text-[0.8125rem] font-semibold text-ink-soft">{department}</p>}
          </div>
        </div>
        <a
          href={`tel:${mobile}`}
          aria-label={`${mobileKind} ${mobile}: tap to call`}
          className={cn("press inline-flex flex-col items-start rounded-xl px-4 py-2 transition focus-visible:outline-2 focus-visible:outline-offset-2", ACCENT_BUTTON)}
        >
          <span className="text-[0.625rem] font-bold uppercase tracking-[0.14em] text-accent-50">{mobileKind}</span>
          <span className="flex items-center gap-2 font-mono text-[1.625rem] font-extrabold leading-none tracking-wide">
            <PhoneCall className="size-5" aria-hidden />
            {mobile}
          </span>
        </a>
      </div>
    </div>
  );
}
