// components/raise/shared/RaiseCard.tsx
//
// THE SHELL OF ONE OF THE THREE BIG CARDS of the Raise Incident page (1 Incident & Location, 2 Title & Description, 3 Contact & Submit): the glass panel, the soft light along its top edge and in its corner, the round icon tile, the coloured heading
// with its small line, and the badge at the right. It used to be written out three times in RaiseIncidentForm; now each card says only what is different: its colour, icon, words and badge.
//   <RaiseCard id="raise-anchor-card-2" tone="violet" icon={FileText} step={2} title="Title & Description" subtitle="…" locked={!unlocked} aside={<Badge …/>}> …the card's own content… </RaiseCard>
// The page's own anchors (raise-anchor-card-N) are the ids given here: the saved-draft restore scrolls to them.
// The colours are written out in full in TONES (Tailwind finds a class only when it is written whole).

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { panelGlassClass } from "@/components/raise/constants";
import { useFlowStep, type FlowStepOptions } from "@/components/raise/shared/useFlowStep";

export type RaiseCardTone = "sky" | "violet" | "teal";

const TONES: Record<RaiseCardTone, { line: string; glow: string; tile: string; heading: string }> = {
  sky: {
    line: "via-sky-400/75",
    glow: "bg-sky-400",
    tile: "bg-sky-500/15 text-sky-700 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300 dark:ring-sky-400/45",
    heading: "from-sky-700 via-blue-600 to-cyan-600 dark:from-sky-300 dark:via-cyan-200 dark:to-blue-300",
  },
  violet: {
    line: "via-violet-400/75",
    glow: "bg-violet-400",
    tile: "bg-violet-500/15 text-violet-700 ring-violet-500/35 dark:bg-violet-400/20 dark:text-violet-300 dark:ring-violet-400/45",
    heading: "from-violet-700 via-purple-600 to-fuchsia-600 dark:from-violet-300 dark:via-purple-200 dark:to-fuchsia-300",
  },
  teal: {
    line: "via-teal-400/75",
    glow: "bg-teal-400",
    tile: "bg-teal-500/15 text-teal-700 ring-teal-500/35 dark:bg-teal-400/20 dark:text-teal-300 dark:ring-teal-400/45",
    heading: "from-teal-700 via-emerald-600 to-cyan-600 dark:from-teal-300 dark:via-emerald-200 dark:to-cyan-300",
  },
};

export interface RaiseCardProps {
  id: string;
  tone: RaiseCardTone;
  icon: LucideIcon;
  /** The number before the title ("1 · Incident & Location"). */
  step: number;
  title: string;
  subtitle: string;
  /** What stands at the right of the heading: the status badge (and, in card 1, the "for myself / another user" switch). */
  aside?: React.ReactNode;
  /** A card that is not unlocked yet is a little dimmer; leave out for a card that is never locked. */
  locked?: boolean;
  /** Takes the card into the page's flow (components/raise/shared/useFlowStep.ts): when it is the part the person works on now, it wears the same glow as a step of a check. Leave out for a card that never glows (card 1 holds the checks, whose steps glow). */
  flow?: FlowStepOptions;
  children: React.ReactNode;
}

export function RaiseCard({ id, tone, icon: Icon, step, title, subtitle, aside, locked, flow, children }: RaiseCardProps) {
  const t = TONES[tone];
  // a card outside the flow is registered as never enabled, so the hook can always be called
  const { ref, isActive } = useFlowStep<HTMLElement>(flow ?? { enabled: false });
  return (
    <section
      ref={ref}
      id={id}
      data-step-active={isActive ? "true" : undefined}
      className={cn(panelGlassClass, flow && "step-card step-card-panel", isActive && "border-transparent", locked && "opacity-75")}
    >
      <span aria-hidden className={cn("pointer-events-none absolute inset-x-8 -top-px h-px bg-linear-to-r from-transparent to-transparent", t.line)} />
      <span aria-hidden className={cn("pointer-events-none absolute -right-12 -top-12 size-40 rounded-full opacity-15 blur-3xl dark:opacity-25", t.glow)} />

      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-sky-500/15 pb-4 dark:border-sky-400/15">
        <div className="flex items-center gap-3">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-2xl ring-1", t.tile)}>
            <Icon className="size-5" />
          </span>
          <div>
            <h2 className={cn("bg-linear-to-r bg-clip-text font-heading text-[1.1875rem] font-extrabold leading-tight tracking-[-0.015em] text-transparent", t.heading)}>
              {step} · {title}
            </h2>
            <p className="mt-0.5 text-[0.75rem] font-medium text-ink-soft">{subtitle}</p>
          </div>
        </div>
        {aside && <div className="flex flex-wrap items-center gap-2.5">{aside}</div>}
      </div>

      {children}
    </section>
  );
}
