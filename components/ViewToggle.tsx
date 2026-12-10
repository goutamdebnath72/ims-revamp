// components/ViewToggle.tsx
"use client";

import * as React from "react";
import { Cpu } from "lucide-react";
import { SYSTEM_INCIDENT_TYPES } from "@/lib/constants";
import { cn } from "dsp-shared/cn";
import { Tooltip } from "@/components/ui";

export interface ViewToggleProps {
  selectedView: string;
  onChange: (view: "general" | "system") => void;
}

function getTypeDotClass(type: string): string {
  if (type.startsWith("SAP FUNCTIONAL")) {
    return "bg-sky-500 shadow-[0_0_0.5rem_rgb(14_165_233/0.7)] dark:bg-sky-400";
  }
  if (type.startsWith("SAP-")) {
    return "bg-violet-500 shadow-[0_0_0.5rem_rgb(139_92_246/0.7)] dark:bg-violet-400";
  }
  return "bg-emerald-500 shadow-[0_0_0.5rem_rgb(16_185_129/0.7)] dark:bg-emerald-400";
}

export default function ViewToggle({ selectedView, onChange }: ViewToggleProps) {
  const isGeneral = selectedView === "general";

  const systemTooltipContent = (
    <div className="relative overflow-hidden rounded-[1.5rem] p-4 text-left">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary-400/75 to-transparent"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary-400 opacity-20 blur-2xl dark:opacity-30"
      />

      <div className="relative flex items-center justify-between gap-3 border-b border-sky-500/15 pb-2.5 dark:border-sky-400/20">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary-500/15 text-primary-700 ring-1 ring-primary-500/35 dark:bg-primary-400/20 dark:text-primary-300 dark:ring-primary-400/40">
            <Cpu className="size-4" />
          </span>
          <div>
            <p className="font-heading text-[0.875rem] font-bold leading-tight text-ink">
              System Incident Types
            </p>
            <p className="text-[0.6875rem] font-medium text-ink-soft">
              SAP &amp; enterprise modules
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-primary-500/25 bg-primary-500/10 px-2.5 py-0.5 text-[0.6875rem] font-bold text-primary-700 dark:border-primary-400/30 dark:bg-primary-400/15 dark:text-primary-300">
          {SYSTEM_INCIDENT_TYPES.length} types
        </span>
      </div>

      <ul className="relative mt-2.5 grid grid-cols-2 gap-1.5">
        {SYSTEM_INCIDENT_TYPES.map((type) => (
          <li
            key={type}
            className="flex items-center gap-2 rounded-lg border border-sky-500/15 bg-white/75 px-2.5 py-1.5 odd:last:col-span-2 dark:border-sky-400/15 dark:bg-white/[0.04]"
          >
            <span
              aria-hidden
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                getTypeDotClass(type)
              )}
            />
            <span className="whitespace-nowrap text-[0.6875rem] font-semibold leading-tight tracking-[0.01em] text-ink/90">
              {type}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="relative inline-grid grid-cols-2 rounded-full border border-sky-500/25 bg-white/85 p-1 shadow-[0_1px_0_rgb(255_255_255/0.85)_inset,0_0.35rem_1rem_-0.4rem_rgb(3_105_161/0.18)] backdrop-blur-xl dark:border-sky-400/25 dark:bg-gradient-to-r dark:from-sky-950/75 dark:via-[#0d2236]/90 dark:to-[#071522]/95 dark:shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_0.5rem_1.25rem_-0.4rem_rgb(0_0_0/0.6)]">
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute bottom-1 top-1 w-[calc(50%-0.25rem)] rounded-full bg-gradient-to-br from-primary-500 to-primary-700 shadow-sm transition-transform duration-300 ease-out",
          isGeneral ? "left-1 translate-x-0" : "left-1 translate-x-full"
        )}
      />

      <button
        type="button"
        onClick={() => onChange("general")}
        className={cn(
          "relative z-10 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:px-5 sm:text-sm",
          isGeneral ? "text-white" : "text-ink-soft hover:text-ink"
        )}
      >
        General View
      </button>

      <Tooltip
        content={systemTooltipContent}
        side="bottom"
        sideOffset={10}
        className="w-[29rem] max-w-[calc(100vw-2rem)] rounded-[1.5rem] border border-sky-500/25 bg-gradient-to-br from-sky-50/95 via-white/95 to-white/95 p-0 text-ink backdrop-blur-xl shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_1.35rem_3rem_-0.75rem_rgb(3_105_161/0.25)] dark:border-sky-400/30 dark:bg-gradient-to-br dark:from-sky-950/90 dark:via-[#0b1f33]/95 dark:to-[#071420]/98 dark:text-ink dark:shadow-[0_1px_0_rgb(255_255_255/0.14)_inset,0_1.5rem_3.25rem_-0.75rem_rgb(0_0_0/0.85)]"
        arrowClassName="fill-sky-50 dark:fill-[#0d2236]"
      >
        <button
          type="button"
          onClick={() => onChange("system")}
          className={cn(
            "relative z-10 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:px-5 sm:text-sm",
            !isGeneral ? "text-white" : "text-ink-soft hover:text-ink"
          )}
        >
          System View
        </button>
      </Tooltip>
    </div>
  );
}
