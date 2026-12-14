"use client";

// components/dashboard/CardHead.tsx
// THE HEAD OF A DASHBOARD CARD: a round-cornered icon box, the card's title and one line under it. The three cards that have one (Incidents by Status, Open Incidents by Priority, Recent Activity) were three copies of this; they share it now.
// `fit`: the card sits in a one-screen page (fitPage.css), so the icon, the title and the line follow the card's own height (the --fit-* sizes there) instead of the fixed ones.
import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "dsp-shared/cn";

/** The icon box's colours, by card. */
export const CARD_HEAD_TONE = {
  sky: "bg-sky-500/15 text-sky-700 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300 dark:ring-sky-400/45",
  violet: "bg-violet-500/15 text-violet-700 ring-violet-500/35 dark:bg-violet-400/20 dark:text-violet-300 dark:ring-violet-400/45",
  cyan: "bg-cyan-500/15 text-cyan-700 ring-cyan-500/35 dark:bg-cyan-400/20 dark:text-cyan-300 dark:ring-cyan-400/45",
} as const;

export function CardHead({ icon: Icon, tone, title, sub, fit, className }: {
  icon: LucideIcon;
  tone: keyof typeof CARD_HEAD_TONE;
  title: string;
  sub: string;
  fit?: boolean;
  className?: string;
}) {
  return (
    <header className={cn("flex items-center gap-3", className)}>
      <span className={cn("grid shrink-0 place-items-center rounded-2xl ring-1", fit ? "size-[var(--fit-icon)]" : "size-10", CARD_HEAD_TONE[tone])}>
        <Icon className={fit ? "size-[55%]" : "size-5"} />
      </span>
      <div className="min-w-0">
        <h3 className={cn("font-heading font-bold leading-tight tracking-tight text-ink", fit ? "text-[length:var(--fit-text-lg)]" : "text-[1.125rem] sm:text-[1.25rem]")}>{title}</h3>
        <p className={cn("font-semibold text-ink/80", fit ? "text-[length:var(--fit-text-sm)]" : "text-[0.75rem]")}>{sub}</p>
      </div>
    </header>
  );
}
