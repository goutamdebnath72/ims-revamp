"use client";

import * as React from "react";
import { BookOpen } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { LanLightsKnowledgeModal } from "@/components/raise/connectivity/LanLightsKnowledgeModal";

export type LanLightsAnswer = "" | "off" | "blinking_ok";

/**
 * `isAdmin` (admin or sup-admin) adds the knowledge button; nobody else sees it.
 * The picture's two buttons and the two answer boxes under it are ONE answer:
 * `outcome` is that answer (the picture follows it) and `onOutcome` records a click on either pair.
 * With no answer yet neither button is lit and the picture shows the healthy lights as the reference.
 */
export function LanPortVisual({
  isAdmin = false,
  outcome,
  onOutcome,
}: {
  isAdmin?: boolean;
  outcome: LanLightsAnswer;
  onOutcome: (next: "off" | "blinking_ok") => void;
}) {
  const [knowledgeOpen, setKnowledgeOpen] = React.useState(false);
  const isHealthy = outcome !== "off";

  return (
    <div className="rounded-2xl border border-sky-500/25 bg-white/80 p-4 dark:border-sky-400/25 dark:bg-[#071525]/85">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/15 pb-3 dark:border-sky-400/15">
        <div>
          <p className="text-[0.8125rem] font-bold text-ink">
            Rear View of PC System Unit &amp; RJ-45 LAN Port Guide
          </p>
          <p className="text-[0.75rem] text-ink-soft">
            Look behind your desktop CPU where the network cable plugs in.
          </p>
        </div>

        <div
          role="group"
          aria-label="What the LAN lights show (the same answer as the two boxes below)"
          className="inline-grid grid-cols-2 rounded-full border border-sky-500/20 bg-sky-500/5 p-0.5 dark:border-sky-400/20 dark:bg-white/4"
        >
          <button
            type="button"
            onClick={() => onOutcome("blinking_ok")}
            className={cn(
              "cursor-pointer rounded-full px-3 py-1 text-[0.6875rem] font-bold transition",
              outcome === "blinking_ok"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-ink-soft hover:text-ink"
            )}
          >
            Lights Present (OK)
          </button>
          <button
            type="button"
            onClick={() => onOutcome("off")}
            className={cn(
              "cursor-pointer rounded-full px-3 py-1 text-[0.6875rem] font-bold transition",
              outcome === "off"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-ink-soft hover:text-ink"
            )}
          >
            Lights OFF (Faulty)
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 items-center gap-4 md:grid-cols-12">
        {/* Left: Rear of PC System Unit */}
        <div className="md:col-span-6">
          <div className="relative mx-auto max-w-78 rounded-xl border border-slate-400/50 bg-linear-to-b from-slate-200 to-slate-300 p-3 shadow-inner dark:border-slate-600/70 dark:from-slate-800 dark:to-slate-900">
            <div className="flex items-center justify-between text-[0.625rem] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <span>Rear of PC CPU</span>
              <span>I/O Panel</span>
            </div>

            {/* PSU Grill */}
            <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-400/50 bg-slate-300/70 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950/60">
              <div className="grid grid-cols-6 gap-1">
                {Array.from({ length: 12 }).map((_, idx) => (
                  <span
                    key={idx}
                    className="size-1 rounded-full bg-slate-600/75 dark:bg-slate-500/80"
                  />
                ))}
              </div>
              <span className="rounded border border-slate-500/50 px-1.5 py-0.5 font-mono text-[0.5625rem] text-slate-700 dark:text-slate-300">
                POWER
              </span>
            </div>

            {/* Motherboard I/O + NIC section */}
            <div className="mt-2.5 grid grid-cols-12 gap-2">
              <div className="col-span-3 space-y-1.5 rounded-lg border border-slate-400/50 bg-slate-100/75 p-2 dark:border-slate-700 dark:bg-slate-950/60">
                <div className="h-3 rounded bg-slate-400/70 dark:bg-slate-700" />
                <div className="h-2.5 rounded bg-sky-500/50 dark:bg-sky-700/70" />
                <div className="h-2.5 rounded bg-slate-400/70 dark:bg-slate-700" />
                <p className="text-center font-mono text-[0.5rem] text-slate-600 dark:text-slate-400">
                  USB/VGA
                </p>
              </div>

              {/* Primary DSP Intranet LAN Card */}
              <div className="relative col-span-9 rounded-lg border-2 border-sky-500/65 bg-slate-800 p-2.5 text-white shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[0.5625rem] font-bold text-sky-300">
                    LAN PORT (10.141.x.x)
                  </span>
                </div>

                {/* Miniature Vertical RJ-45 Jack + Plugged Cable */}
                <div className="mt-2 flex items-center gap-2.5">
                  {/* Vertical socket + right-exiting attached cable */}
                  <div className="flex shrink-0 items-center">
                    <div className="relative flex h-11 w-9 items-center justify-end rounded border border-slate-400 bg-slate-900 pr-0.5 shadow-inner">
                      {/* Two tiny round LEDs stacked vertically on the left side: Amber BLINKING on top, Green FIXED below (the usual pair; a few PCs differ, see the legend) */}
                      <span
                        aria-label={
                          isHealthy
                            ? "Amber activity light blinking"
                            : "Amber activity light off"
                        }
                        className={cn(
                          "absolute top-2 left-1.5 size-1.5 rounded-full transition",
                          isHealthy
                            ? "nic-amber-led bg-amber-400 shadow-[0_0_6px_#f59e0b]"
                            : "bg-slate-600"
                        )}
                      />
                      <span
                        aria-label={
                          isHealthy
                            ? "Green link light fixed"
                            : "Green link light off"
                        }
                        className={cn(
                          "absolute bottom-2 left-1.5 size-1.5 rounded-full transition",
                          isHealthy
                            ? "bg-emerald-400 shadow-[0_0_6px_#22c55e]"
                            : "bg-slate-600"
                        )}
                      />
                      {/* Vertical RJ-45 plug head inside right cavity */}
                      <div className="h-7 w-4 rounded-l-sm border border-sky-300/75 bg-sky-200/85" />
                    </div>
                    {/* Flush attached boot + cable exiting right */}
                    <div className="h-3 w-1.5 rounded-r-sm bg-sky-600" />
                    <div className="h-1.5 w-3.5 rounded-r-full bg-sky-400/90" />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[0.625rem] font-semibold text-slate-100">
                      RJ-45 Cable Fitted
                    </span>
                    <span className="text-[0.5625rem] text-slate-300">
                      {isHealthy
                        ? "Top: Amber blink · Bottom: Green solid"
                        : "Both LEDs unlit / dead"}
                    </span>
                    <span className="mt-0.5 font-mono text-[0.5rem] text-sky-300">
                      → to Wall I/O Socket
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Secondary PCIe Exclusive NIC notice */}
            <div className="mt-2 flex items-center justify-between rounded-lg border border-dashed border-amber-600/50 bg-amber-500/10 px-2 py-1 text-[0.5625rem] text-amber-900 dark:border-amber-400/40 dark:bg-amber-950/35 dark:text-amber-200">
              <span>2nd LAN Card (very few PCs)</span>
              <span className="font-semibold">Exclusive Net (No 10.141)</span>
            </div>

            {/* Only for admin and sup-admin: I explain what the lights really mean here (knowledge, not a step) */}
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setKnowledgeOpen(true)}
                  className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-sky-500 via-indigo-500 to-violet-600 px-3 py-2 text-[0.75rem] font-extrabold text-white shadow-[0_0.375rem_1rem_-0.25rem_rgb(99_102_241/0.65)] transition hover:brightness-110 active:scale-[0.99]"
                >
                  <BookOpen className="size-4" />
                  What do the lights mean? (Knowledge)
                </button>
                <LanLightsKnowledgeModal
                  open={knowledgeOpen}
                  onOpenChange={setKnowledgeOpen}
                />
              </>
            )}
          </div>
        </div>

        {/* Right: Zoomed RJ-45 Close-up with Animated LEDs & Legend */}
        <div className="md:col-span-6">
          <div className="rounded-xl border border-slate-300/80 bg-slate-900 p-4 text-white shadow-md dark:border-slate-700">
            <div className="flex items-center justify-between">
              <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-sky-300">
                Zoomed LAN Port View
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[0.625rem] font-bold",
                  isHealthy
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40"
                )}
              >
                {isHealthy ? "Normal Physical Link" : "No Signal / Unplugged"}
              </span>
            </div>

            {/* Large detailed Vertical RJ-45 receptacle + plug rotated left (LEDs UP & DOWN) */}
            <div className="mt-3 flex items-center justify-center py-1">
              <div className="flex items-center">
                <div className="relative flex h-36 w-32 items-center justify-between rounded-lg border-2 border-slate-500 bg-linear-to-r from-slate-700 to-slate-800 py-2.5 pr-2 pl-2.5 shadow-inner">
                  {/* Left vertical column: Amber LED (blinks) on TOP, Green LED (fixed) at the BOTTOM */}
                  <div className="flex h-full flex-col items-center justify-between py-2">
                    <div className="flex flex-col items-center gap-1">
                      <span
                        aria-label={
                          isHealthy
                            ? "Amber activity light blinking at top"
                            : "Amber activity light off at top"
                        }
                        className={cn(
                          "inline-block size-3.5 rounded-full border border-black/40 transition-all",
                          isHealthy
                            ? "nic-amber-led bg-amber-400 shadow-[0_0_12px_3px_rgba(245,158,11,0.85)]"
                            : "bg-slate-900/90"
                        )}
                      />
                      <span className="font-mono text-[0.5625rem] font-bold text-amber-300">
                        {isHealthy ? "BLINK" : "OFF"}
                      </span>
                    </div>

                    <div className="flex flex-col items-center gap-1">
                      <span className="font-mono text-[0.5625rem] font-bold text-emerald-300">
                        {isHealthy ? "FIXED" : "OFF"}
                      </span>
                      <span
                        aria-label={
                          isHealthy
                            ? "Green link light glowing fixed at bottom"
                            : "Green link light off at bottom"
                        }
                        className={cn(
                          "inline-block size-3.5 rounded-full border border-black/40 transition-all",
                          isHealthy
                            ? "bg-emerald-400 shadow-[0_0_12px_3px_rgba(34,197,94,0.85)]"
                            : "bg-slate-900/90"
                        )}
                      />
                    </div>
                  </div>

                  {/* Inner Vertical RJ-45 Cavity & Fitted Connector */}
                  <div className="relative flex h-24 w-16 items-center justify-end rounded border-2 border-slate-950 bg-slate-950 pr-0.5">
                    {/* Vertical gold contact pins along left cavity wall */}
                    <div className="absolute left-0.5 flex flex-col gap-1">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <span
                          key={idx}
                          className="h-1 w-2 rounded-r bg-amber-300/80"
                        />
                      ))}
                    </div>
                    {/* Translucent RJ-45 connector head rotated left */}
                    <div className="relative flex h-16 w-10 items-center justify-center rounded-l border border-sky-200/75 bg-linear-to-r from-sky-200/85 to-sky-400/75 shadow">
                      {/* Locking latch tab on left side */}
                      <div className="absolute left-1 h-6 w-1.5 rounded-sm bg-slate-700/70" />
                      <span className="-rotate-90 font-mono text-[0.5rem] font-extrabold tracking-tight text-slate-900">
                        RJ-45
                      </span>
                    </div>
                  </div>
                </div>

                {/* Flush attached cable strain boot + LAN cable exiting right */}
                <div className="flex items-center">
                  <div className="h-7 w-3 rounded-r-md bg-sky-600 shadow" />
                  <div className="h-3.5 w-10 rounded-r-full bg-linear-to-r from-sky-500 to-sky-400 shadow-sm" />
                </div>
              </div>
            </div>

            {/* Clear legend bullets */}
            <div className="mt-2 space-y-1.5 rounded-lg bg-slate-950/60 p-2.5 text-[0.75rem]">
              <div className="flex items-start gap-2">
                <span className="nic-amber-led mt-1 inline-block size-2.5 shrink-0 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
                <span>
                  <strong className="text-amber-300">
                    Amber / Orange (Top):
                  </strong>{" "}
                  <strong>Blinks</strong> repeatedly for data activity.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-1 inline-block size-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#22c55e]" />
                <span>
                  <strong className="text-emerald-300">
                    Green Light (Bottom):
                  </strong>{" "}
                  Stays <strong>fixed (steady)</strong> continuously.
                </span>
              </div>
              <p className="text-[0.6875rem] text-slate-300">
                On a few PCs the colours differ (green may blink and orange stay
                fixed, or other colours). What always holds:{" "}
                <strong>one light at the top, one at the bottom</strong>, and{" "}
                <strong>one stays fixed while the other blinks</strong>.
              </p>
              <p className="border-t border-slate-800 pt-1.5 text-[0.6875rem] text-slate-300">
                Most PCs have only <strong>1 LAN port</strong>. Only if yours is
                one of the very few PCs with <strong>2 LAN cards</strong>,
                switch over the port and check the network availability.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
