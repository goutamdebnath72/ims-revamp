"use client";

import * as React from "react";
import { Cable, CheckCircle2, Eye, Lightbulb, Wrench } from "lucide-react";
import {
  Button,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui";
import { cn } from "dsp-shared/cn";
import {
  LAN_LIGHTS_CASES,
  LAN_LIGHTS_NOTES,
  LAN_LIGHTS_ROLES,
  LAN_LIGHTS_RULES,
  type LanLightsCase,
  type LanLightsTone,
  type LedState,
} from "@/lib/lan-lights-knowledge";

/** The colours of each case: I keep them in one place, so every card is built the same way. */
const TONE: Record<
  LanLightsTone,
  { card: string; badge: string; title: string; dot: string }
> = {
  rose: {
    card: "border-rose-500/45 bg-linear-to-br from-rose-500/14 via-rose-500/5 to-transparent shadow-[0_0.5rem_1.5rem_-0.5rem_rgb(244_63_94/0.45)]",
    badge: "bg-linear-to-r from-rose-500 to-pink-600 text-white",
    title: "text-rose-800 dark:text-rose-200",
    dot: "bg-rose-400",
  },
  amber: {
    card: "border-amber-500/50 bg-linear-to-br from-amber-500/16 via-amber-500/5 to-transparent shadow-[0_0.5rem_1.5rem_-0.5rem_rgb(245_158_11/0.45)]",
    badge: "bg-linear-to-r from-amber-500 to-orange-500 text-white",
    title: "text-amber-800 dark:text-amber-200",
    dot: "bg-amber-400",
  },
  emerald: {
    card: "border-emerald-500/45 bg-linear-to-br from-emerald-500/14 via-emerald-500/5 to-transparent shadow-[0_0.5rem_1.5rem_-0.5rem_rgb(16_185_129/0.45)]",
    badge: "bg-linear-to-r from-emerald-500 to-teal-600 text-white",
    title: "text-emerald-800 dark:text-emerald-200",
    dot: "bg-emerald-400",
  },
  violet: {
    card: "border-violet-500/45 bg-linear-to-br from-violet-500/14 via-violet-500/5 to-transparent shadow-[0_0.5rem_1.5rem_-0.5rem_rgb(139_92_246/0.45)]",
    badge: "bg-linear-to-r from-violet-500 to-purple-600 text-white",
    title: "text-violet-800 dark:text-violet-200",
    dot: "bg-violet-400",
  },
};

const CASE_LETTER: Record<LanLightsCase["id"], string> = {
  "both-off": "A",
  "link-only": "B",
  "both-on": "C",
  "blink-only": "D",
};

const STATE_WORD: Record<LedState, string> = {
  off: "OFF",
  steady: "STEADY",
  blink: "BLINK",
};

/** One small round light: dark when off, glowing when steady, glowing and flashing when blinking. */
function Led({
  state,
  colour,
  big = false,
}: {
  state: LedState;
  colour: "amber" | "green";
  big?: boolean;
}) {
  const on = state !== "off";
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0 rounded-full border border-black/40 transition",
        big ? "size-5" : "size-3.5",
        !on && "bg-slate-900/90",
        on &&
          colour === "amber" &&
          "bg-amber-400 shadow-[0_0_0.875rem_0.25rem_rgba(245,158,11,0.8)]",
        on &&
          colour === "green" &&
          "bg-emerald-400 shadow-[0_0_0.875rem_0.25rem_rgba(34,197,94,0.8)]",
        state === "blink" && "nic-amber-led"
      )}
    />
  );
}

/** The LAN port picture of one case, with its two lights and their words. */
function PortPicture({ top, bottom }: { top: LedState; bottom: LedState }) {
  return (
    <div
      role="img"
      aria-label={`LAN port: top light ${STATE_WORD[top]}, bottom light ${STATE_WORD[bottom]}`}
      className="flex items-center justify-center"
    >
      <div className="flex items-center">
        <div className="flex h-[7.25rem] w-[6.5rem] items-center justify-between rounded-lg border-2 border-slate-500 bg-linear-to-r from-slate-700 to-slate-800 py-2 pr-2 pl-2.5 shadow-inner">
          <div className="flex h-full flex-col items-center justify-between py-1">
            <div className="flex flex-col items-center gap-0.5">
              <Led state={top} colour="amber" />
              <span className="font-mono text-[0.5rem] font-bold text-amber-300">
                {STATE_WORD[top]}
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-mono text-[0.5rem] font-bold text-emerald-300">
                {STATE_WORD[bottom]}
              </span>
              <Led state={bottom} colour="green" />
            </div>
          </div>
          <div className="relative flex h-[4.75rem] w-[3.25rem] items-center justify-end rounded border-2 border-slate-950 bg-slate-950 pr-0.5">
            <div className="flex h-[3.25rem] w-[2rem] items-center justify-center rounded-l border border-sky-200/75 bg-linear-to-r from-sky-200/85 to-sky-400/75">
              <span className="-rotate-90 font-mono text-[0.4375rem] font-extrabold text-slate-900">
                RJ-45
              </span>
            </div>
          </div>
        </div>
        <div className="h-5 w-2 rounded-r-md bg-sky-600" />
        <div className="h-2.5 w-6 rounded-r-full bg-linear-to-r from-sky-500 to-sky-400" />
      </div>
    </div>
  );
}

function CaseCard({ item }: { item: LanLightsCase }) {
  const tone = TONE[item.tone];
  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-2xl border-2 p-4",
        tone.card
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-xl text-base font-black shadow-sm",
            tone.badge
          )}
        >
          {CASE_LETTER[item.id]}
        </span>
        <h3 className={cn("text-[0.9375rem] leading-snug font-extrabold", tone.title)}>
          {item.seen}
        </h3>
      </div>

      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[auto_1fr]">
        <div className="rounded-xl bg-slate-900 p-3 shadow-inner">
          <PortPicture top={item.top} bottom={item.bottom} />
        </div>
        <p className="text-[0.8125rem] leading-relaxed text-ink">
          <span className="font-bold">What it means: </span>
          {item.meaning}
        </p>
      </div>

      <div>
        <p className="mb-1 text-[0.6875rem] font-extrabold tracking-wider text-ink-soft uppercase">
          Usual reasons
        </p>
        <ul className="space-y-1">
          {item.causes.map((c) => (
            <li key={c} className="flex items-start gap-2 text-[0.8125rem] text-ink">
              <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", tone.dot)} />
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex items-start gap-2 rounded-xl border border-line/60 bg-white/70 px-3 py-2 dark:bg-white/5">
        <Wrench className="mt-0.5 size-4 shrink-0 text-ink-soft" />
        <p className="text-[0.8125rem] font-semibold text-ink">{item.next}</p>
      </div>
    </article>
  );
}

export interface LanLightsKnowledgeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Knowledge only: what the two LAN lights mean. Only admin and sup-admin open it (LanPortVisual gives nobody else the button). */
export function LanLightsKnowledgeModal({
  open,
  onOpenChange,
}: LanLightsKnowledgeModalProps) {
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[94dvh] w-[min(72rem,calc(100vw-1.5rem))] flex-col overflow-hidden p-5 sm:p-6">
        <DialogHeader className="mb-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-sky-500 to-indigo-600 text-white shadow-md">
              <Cable className="size-5" />
            </span>
            <div>
              <DialogTitle className="text-xl sm:text-2xl">
                What the LAN Port Lights Really Tell You
              </DialogTitle>
              <DialogDescription>
                For your knowledge. The cable is plugged in, there is no network:
                which light is on, and what does it mean?
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          {/* The two roles */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/40 bg-linear-to-br from-emerald-500/14 to-transparent p-3.5">
              <Led state="steady" colour="green" big />
              <div>
                <p className="text-[0.9375rem] font-extrabold text-emerald-800 dark:text-emerald-300">
                  {LAN_LIGHTS_ROLES.steady.name}{" "}
                  <span className="font-semibold text-ink-soft">
                    = {LAN_LIGHTS_ROLES.steady.also}
                  </span>
                </p>
                <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-ink">
                  {LAN_LIGHTS_ROLES.steady.says}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-amber-500/45 bg-linear-to-br from-amber-500/16 to-transparent p-3.5">
              <Led state="blink" colour="amber" big />
              <div>
                <p className="text-[0.9375rem] font-extrabold text-amber-800 dark:text-amber-300">
                  {LAN_LIGHTS_ROLES.blink.name}{" "}
                  <span className="font-semibold text-ink-soft">
                    = {LAN_LIGHTS_ROLES.blink.also}
                  </span>
                </p>
                <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-ink">
                  {LAN_LIGHTS_ROLES.blink.says}
                </p>
              </div>
            </div>
          </div>

          {/* The four cases */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {LAN_LIGHTS_CASES.map((c) => (
              <CaseCard key={c.id} item={c} />
            ))}
          </div>

          {/* Rule of thumb */}
          <div className="rounded-2xl border-2 border-sky-500/50 bg-linear-to-r from-sky-500/16 via-indigo-500/10 to-violet-500/12 p-4">
            <p className="mb-2 flex items-center gap-2 text-[0.9375rem] font-extrabold text-sky-900 dark:text-sky-200">
              <Lightbulb className="size-4.5" /> Rule of thumb
            </p>
            <ul className="space-y-1.5">
              {LAN_LIGHTS_RULES.map((r) => (
                <li key={r} className="flex items-start gap-2 text-[0.875rem] font-semibold text-ink">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Things to remember */}
          <div className="rounded-2xl border border-line/70 bg-white/60 p-4 dark:bg-white/3">
            <p className="mb-2 flex items-center gap-2 text-[0.875rem] font-extrabold text-ink">
              <Eye className="size-4" /> Good to remember
            </p>
            <ul className="space-y-1.5">
              {LAN_LIGHTS_NOTES.map((n) => (
                <li key={n} className="flex items-start gap-2 text-[0.8125rem] text-ink-soft">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sky-400" />
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <DialogFooter className="mt-3 shrink-0 justify-end border-t border-line/60 pt-3">
          <DialogClose asChild>
            <Button type="button" variant="primary">
              Got it
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
