// components/raise/connectivity/ServiceChecks.tsx
//
// THE FOUR "DOES IT OPEN?" ROWS of a PC check (www.dsp.com, SAP, iLink, Internet), with their two small notices. The list itself is lib/connectivity-services.ts; this is only how it looks and what the buttons say.
// Used by the Network self-check and the CCTV self-check, so a row looks and behaves the same in both. The page that uses it keeps the answers (a Record<ServiceId, ServiceStatus>) and passes them in:
//   <ServiceChecks statuses={serviceStatus} onSet={setOneServiceStatus} onMarkRemainingNotApplicable={...} onOpenProxyGuide={...} />
// Pressing the answer that is already chosen clears it: that is for the page's onSet to do (the Network check also resets its follow-up questions there).
"use client";

import * as React from "react";
import { Globe, Info, Laptop, WifiOff, Wrench, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { SERVICES, tallyServices, type ServiceId, type ServiceStatus, type ServiceStatuses } from "@/lib/connectivity-services";

export const PROXY_TRIGGER_CLASS =
  "inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[0.75rem] font-extrabold text-white shadow-[0_2px_10px_-2px_rgb(245_158_11/0.65)] ring-1 ring-amber-300/60 transition hover:from-amber-600 hover:to-orange-600 dark:from-amber-400 dark:to-orange-500 dark:text-slate-950";

const ICONS: Record<ServiceId, LucideIcon> = { dsp_com: Globe, sap: Laptop, ilink: Wrench, internet: WifiOff };

export interface ServiceChecksProps {
  statuses: ServiceStatuses;
  onSet: (id: ServiceId, next: ServiceStatus) => void;
  onMarkRemainingNotApplicable: () => void;
  onOpenProxyGuide: () => void;
  /** The page shows its own proxy button elsewhere (its advice box), so the one on the Internet row hides. */
  proxyButtonElsewhere?: boolean;
}

export function ServiceChecks({ statuses, onSet, onMarkRemainingNotApplicable, onOpenProxyGuide, proxyButtonElsewhere = false }: ServiceChecksProps) {
  const t = tallyServices(statuses);
  // The notice below carries its own proxy button; while it is shown, the button on the Internet row hides so the same button is not there twice (my rule, 2026-12-21).
  const proxyNotice = t.allAnswered && t.failing.length === 0 && t.open.length > 0 && statuses.internet === "not_applicable";
  return (
    <>
      <div className="mt-3 space-y-2">
        {SERVICES.map((svc) => {
          const status = statuses[svc.id];
          const Icon = ICONS[svc.id];
          return (
            <div
              key={svc.id}
              className={cn(
                "flex flex-col gap-2 rounded-xl border bg-white/75 px-3.5 py-2.5 transition sm:flex-row sm:items-center sm:justify-between dark:bg-white/[0.04]",
                status === "not_open"
                  ? "border-rose-500/45 bg-rose-500/[0.06] dark:border-rose-400/45"
                  : status === "open"
                    ? "border-emerald-500/45 bg-emerald-500/[0.06] dark:border-emerald-400/45"
                    : "border-line"
              )}
            >
              <div className="flex items-center gap-2.5">
                <Icon className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
                <div>
                  <span className="text-[0.8125rem] font-bold text-ink">{svc.label}</span>
                  <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] text-ink-soft">
                    <span>{svc.hint}</span>
                    {svc.id === "internet" && !proxyNotice && !proxyButtonElsewhere && (
                      <button type="button" onClick={onOpenProxyGuide} className={PROXY_TRIGGER_CLASS}>
                        Check Windows Proxy
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSet(svc.id, "open")}
                  className={cn(
                    "press cursor-pointer rounded-lg border px-2.5 py-1 text-[0.75rem] font-bold transition",
                    status === "open"
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                      : "border-line bg-white/80 text-ink-soft hover:border-emerald-500/45 hover:text-ink dark:bg-white/[0.05]"
                  )}
                >
                  Opens
                </button>
                <button
                  type="button"
                  onClick={() => onSet(svc.id, "not_open")}
                  className={cn(
                    "press cursor-pointer rounded-lg border px-2.5 py-1 text-[0.75rem] font-bold transition",
                    status === "not_open"
                      ? "border-rose-600 bg-rose-600 text-white shadow-sm"
                      : "border-line bg-white/80 text-ink-soft hover:border-rose-500/45 hover:text-ink dark:bg-white/[0.05]"
                  )}
                >
                  Does Not Open
                </button>
                {svc.optional && (
                  <button
                    type="button"
                    onClick={() => onSet(svc.id, "not_applicable")}
                    className={cn(
                      "press cursor-pointer rounded-lg border px-2.5 py-1 text-[0.75rem] font-bold transition",
                      status === "not_applicable"
                        ? "border-slate-600 bg-slate-600 text-white shadow-sm dark:border-slate-500 dark:bg-slate-600"
                        : "border-line bg-white/80 text-ink-soft hover:border-slate-500/45 hover:text-ink dark:bg-white/[0.05]"
                    )}
                  >
                    {svc.naLabel}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {t.failing.length > 0 && t.open.length === 0 && t.hasUnansweredOptional && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/25 bg-white/75 px-3.5 py-2.5 text-[0.75rem] dark:border-sky-400/20 dark:bg-white/[0.03]">
          <span className="font-medium text-ink-soft">
            Please select the status of the remaining item(s) above — or if they are not installed / proxy is not set on this PC:
          </span>
          <Button type="button" size="sm" variant="outline" onClick={onMarkRemainingNotApplicable}>
            Remaining Not Installed / N/A
          </Button>
        </div>
      )}

      {/* Shown only when the person answered Internet with "Proxy Not Set / N/A" and nothing fails: that is the one answer that needs this word. If Internet opens, the proxy is fine and nothing is said; if something does not open, the next questions take over (my rule, 2026-12-21). */}
      {proxyNotice && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-[0.75rem] text-ink">
          <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
          <span className="min-w-0 flex-1">
            <span className="block">
              <code>Internet (Google / sail.in)</code> opens only when the proxy is set on the PC. Please set it here:
            </span>
            <span className="my-2.5 flex justify-center">
              <button type="button" onClick={onOpenProxyGuide} className={PROXY_TRIGGER_CLASS}>
                Check Windows Proxy
              </button>
            </span>
            <span className="block">
              Then try Google again and change the Internet answer above to <strong>Opens</strong> or <strong>Does Not Open</strong>.
            </span>
          </span>
        </div>
      )}
    </>
  );
}
