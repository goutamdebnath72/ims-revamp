"use client";

import * as React from "react";
import { Check, ShieldCheck } from "lucide-react";
import {
  Button,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  KeyCap,
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
  WindowsKey,
} from "@/components/ui";
import { CopyChip } from "@/components/raise/guide/CopyChip";
import { StepCard } from "@/components/raise/guide/StepCard";
import type { GuideStep } from "@/components/raise/guide/types";
import { useStepZoom } from "@/components/raise/guide/useStepZoom";
import { ZoomPanel } from "@/components/raise/guide/ZoomPanel";

const PROXY_STEPS: GuideStep[] = [
  {
    step: 1,
    title: "Run Box",
    badgeClass:
      "bg-gradient-to-br from-cyan-500 to-teal-600 text-white ring-2 ring-cyan-300/70 dark:ring-cyan-400/50",
    imageSrc: "/images/proxy-guide/step-1-run.jpg",
    imageAlt: "Step 1: Windows Run dialog with inetcpl.cpl typed in Open box",
    imageWidth: 564,
    imageHeight: 339,
    caption: (
      <>
        Clear the Open box, type{" "}
        <code className="rounded bg-cyan-500/18 px-1.5 py-0.5 font-mono font-bold text-cyan-800 dark:text-cyan-300">
          inetcpl.cpl
        </code>{" "}
        and click{" "}
        <span className="font-bold text-cyan-700 dark:text-cyan-300">OK</span>.
      </>
    ),
  },
  {
    step: 2,
    title: "Open Connections",
    badgeClass:
      "bg-gradient-to-br from-amber-500 to-orange-500 text-white ring-2 ring-amber-300/70 dark:ring-amber-400/50",
    imageSrc: "/images/proxy-guide/step-2-general.jpg",
    imageAlt: "Step 2: Internet Properties window showing Connections tab at top",
    imageWidth: 607,
    imageHeight: 775,
    caption: (
      <>
        Click the{" "}
        <span className="rounded bg-amber-500/18 px-1.5 py-0.5 font-bold text-amber-800 dark:text-amber-300">
          Connections
        </span>{" "}
        tab at the top.
      </>
    ),
  },
  {
    step: 3,
    title: "Open LAN Settings",
    badgeClass:
      "bg-gradient-to-br from-emerald-500 to-green-600 text-white ring-2 ring-emerald-300/70 dark:ring-emerald-400/50",
    imageSrc: "/images/proxy-guide/step-3-connections.jpg",
    imageAlt: "Step 3: Connections tab highlighting LAN settings button at bottom right",
    imageWidth: 603,
    imageHeight: 772,
    caption: (
      <>
        At the bottom right, click{" "}
        <span className="rounded bg-emerald-500/18 px-1.5 py-0.5 font-bold text-emerald-800 dark:text-emerald-300">
          LAN settings
        </span>
        .
      </>
    ),
  },
  {
    step: 4,
    title: "Proxy & Port",
    badgeClass:
      "bg-gradient-to-br from-violet-500 to-purple-600 text-white ring-2 ring-violet-300/70 dark:ring-violet-400/50",
    imageSrc: "/images/proxy-guide/step-4-lan-settings.jpg",
    imageAlt: "Step 4: LAN Settings dialog with proxy server, port 3128, and Advanced button",
    imageWidth: 567,
    imageHeight: 501,
    caption: (
      <>
        Tick <strong>Automatically detect</strong>,{" "}
        <strong>untick script</strong>, tick{" "}
        <strong>Use a proxy server</strong> (
        <code className="font-mono font-bold">proxydc.saildsp.co.in</code> :{" "}
        <code className="font-mono font-bold">3128</code>) &amp;{" "}
        <strong>Bypass proxy</strong>, then click{" "}
        <span className="rounded bg-violet-500/18 px-1.5 py-0.5 font-bold text-violet-800 dark:text-violet-300">
          Advanced
        </span>
        .
      </>
    ),
  },
  {
    step: 5,
    title: "Exceptions & OK",
    badgeClass:
      "bg-gradient-to-br from-rose-500 to-pink-600 text-white ring-2 ring-rose-300/70 dark:ring-rose-400/50",
    imageSrc: "/images/proxy-guide/step-5-exceptions.jpg",
    imageAlt: "Step 5: Proxy Settings dialog showing Exceptions field",
    imageWidth: 595,
    imageHeight: 631,
    caption: (
      <>
        Under{" "}
        <span className="rounded bg-rose-500/18 px-1.5 py-0.5 font-bold text-rose-800 dark:text-rose-300">
          Exceptions
        </span>
        , delete everything, paste{" "}
        <code className="break-all font-mono font-bold">
          10.*;128.*;www.dsp.com;*.saildsp.co.*
        </code>{" "}
        and click{" "}
        <span className="font-bold text-sky-700 dark:text-sky-300">OK</span> on
        all boxes one by one.
      </>
    ),
  },
];

/**
 * Firefox keeps its own proxy settings and does NOT read the Windows list above.
 * Its "No proxy for" box wants commas (a semicolon is not a separator), a network
 * mask instead of "10.*", and no trailing "*". Pasting the Windows text there
 * makes Firefox read it as one made-up host name, so nothing bypasses the proxy
 * and the intranet pages fail. Checked against Firefox's own parser
 * (nsProtocolProxyService::LoadHostFilters).
 *   10.*  → 10.0.0.0/8      128.*  → 128.0.0.0/8
 *   *.saildsp.co.*  → saildsp.co.in (also covers every sub-domain)
 *   <local> = same as ticking "Bypass proxy server for local addresses" on Windows.
 */
export const FIREFOX_NO_PROXY_VALUE =
  "<local>, 10.0.0.0/8, 128.0.0.0/8, www.dsp.com, saildsp.co.in";

const FIREFOX_STEPS: GuideStep[] = [
  {
    step: 1,
    title: "Open Firefox Settings",
    badgeClass:
      "bg-gradient-to-br from-violet-500 to-purple-600 text-white ring-2 ring-violet-300/70 dark:ring-violet-400/50",
    imageSrc: "/images/proxy-guide/firefox-1-menu.jpg",
    imageAlt:
      "Firefox menu opened from the three-line button at the top right, with Settings highlighted at the bottom",
    imageWidth: 441,
    imageHeight: 1002,
    caption: (
      <>
        Open Firefox and click the{" "}
        <span className="rounded bg-violet-500/18 px-1.5 py-0.5 font-bold text-violet-800 dark:text-violet-300">
          ☰ menu
        </span>{" "}
        (three lines, top right). Then click{" "}
        <span className="rounded bg-violet-500/18 px-1.5 py-0.5 font-bold text-violet-800 dark:text-violet-300">
          Settings
        </span>{" "}
        at the bottom of the list.
      </>
    ),
  },
  {
    step: 2,
    title: "Find the Proxy Setting",
    badgeClass:
      "bg-gradient-to-br from-cyan-500 to-teal-600 text-white ring-2 ring-cyan-300/70 dark:ring-cyan-400/50",
    imageSrc: "/images/proxy-guide/firefox-2-search.jpg",
    imageAlt:
      "Firefox Settings with proxy typed in the search box and Advanced settings shown in the results",
    imageWidth: 1420,
    imageHeight: 612,
    caption: (
      <>
        In <strong>Find in Settings</strong> type{" "}
        <code className="rounded bg-cyan-500/18 px-1.5 py-0.5 font-mono font-bold text-cyan-800 dark:text-cyan-300">
          proxy
        </code>{" "}
        and click{" "}
        <span className="rounded bg-cyan-500/18 px-1.5 py-0.5 font-bold text-cyan-800 dark:text-cyan-300">
          Advanced settings
        </span>
        . (On an older Firefox you will see a <strong>Settings…</strong> button
        next to <em>Network Settings</em> instead. Click it and go straight to
        Step 4.)
      </>
    ),
  },
  {
    step: 3,
    title: "Open Configure Proxy",
    badgeClass:
      "bg-gradient-to-br from-amber-500 to-orange-500 text-white ring-2 ring-amber-300/70 dark:ring-amber-400/50",
    imageSrc: "/images/proxy-guide/firefox-3-configure-proxy.jpg",
    imageAlt: "Firefox Proxy settings card with the Configure proxy button",
    imageWidth: 1401,
    imageHeight: 534,
    caption: (
      <>
        Scroll to the <strong>Proxy settings</strong> card and click{" "}
        <span className="rounded bg-amber-500/18 px-1.5 py-0.5 font-bold text-amber-800 dark:text-amber-300">
          Configure proxy
        </span>
        .
      </>
    ),
  },
  {
    step: 4,
    title: "Proxy, Port & No proxy for",
    badgeClass:
      "bg-gradient-to-br from-rose-500 to-pink-600 text-white ring-2 ring-rose-300/70 dark:ring-rose-400/50",
    imageSrc: "/images/proxy-guide/firefox-4-connection-settings.jpg",
    imageAlt:
      "Firefox Connection Settings dialog: Manual proxy configuration, proxydc.saildsp.co.in port 3128, the No proxy for box filled with the exceptions text, and the OK button",
    imageWidth: 1127,
    imageHeight: 1258,
    caption: (
      <>
        Choose <strong>Manual proxy configuration</strong>. HTTP Proxy{" "}
        <code className="font-mono font-bold">proxydc.saildsp.co.in</code>, Port{" "}
        <code className="font-mono font-bold">3128</code>, tick{" "}
        <strong>Also use this proxy for HTTPS</strong> and leave SOCKS empty. In{" "}
        <span className="rounded bg-rose-500/18 px-1.5 py-0.5 font-bold text-rose-800 dark:text-rose-300">
          No proxy for
        </span>
        , delete everything, paste{" "}
        <code className="break-all font-mono font-bold">
          {FIREFOX_NO_PROXY_VALUE}
        </code>{" "}
        and click{" "}
        <span className="font-bold text-sky-700 dark:text-sky-300">OK</span>.
      </>
    ),
  },
];

export type ProxyGuideTab = "windows" | "firefox";

export interface WindowsProxyGuideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Which tab to show when the guide opens. Default: Windows / Google Chrome. */
  initialTab?: ProxyGuideTab;
}

export function WindowsProxyGuideModal({
  open,
  onOpenChange,
  initialTab = "windows",
}: WindowsProxyGuideModalProps) {
  const { zoomed: zoomedStep, toggle: toggleZoom, clear: clearZoom, isZoomed } = useStepZoom();
  const [tab, setTab] = React.useState<ProxyGuideTab>(initialTab);

  // Every time the guide is opened it starts on the tab the caller asked for.
  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      clearZoom();
    }
  }, [open, initialTab, clearZoom]);

  const zoomPanel = <ZoomPanel step={zoomedStep} onClose={clearZoom} />;

  return (
    <DialogRoot
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) clearZoom();
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="flex max-h-[94dvh] w-[min(84rem,calc(100vw-1.5rem))] flex-col overflow-hidden p-5 sm:p-6">
        <TabsRoot
          value={tab}
          onValueChange={(v) => {
            setTab(v as ProxyGuideTab);
            clearZoom();
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <DialogHeader className="mb-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <DialogTitle className="text-xl sm:text-2xl">
                  Proxy &amp; Exceptions Guide
                </DialogTitle>
                <DialogDescription>
                  {tab === "windows"
                    ? "Follow the 5 visual steps below on your Windows PC (they also fix Google Chrome and Microsoft Edge). Scroll down to inspect every dialog clearly, or click any image to zoom."
                    : "Mozilla Firefox keeps its own proxy settings. Follow the 4 visual steps below. Click any image to zoom."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <TabsList className="mb-3 w-fit shrink-0">
            <TabsTrigger value="windows">Windows / Google Chrome</TabsTrigger>
            <TabsTrigger value="firefox">Mozilla Firefox</TabsTrigger>
          </TabsList>

          {/* ───────────── Windows / Chrome ───────────── */}
          <TabsContent value="windows" className="mt-0 flex min-h-0 flex-1 flex-col">
            {/* Unmissable HOW TO START Callout + Key Shortcut & 1-Click Copy Values */}
            <div className="mb-3.5 shrink-0 space-y-2.5 rounded-2xl border-2 border-amber-500/65 bg-gradient-to-r from-amber-500/16 via-amber-400/10 to-cyan-500/10 p-3.5 shadow-[0_6px_22px_-6px_rgb(245_158_11/0.4)] dark:border-amber-400/60 dark:from-amber-500/18 dark:via-amber-950/35 dark:to-cyan-950/30">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1 text-[0.75rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                    Start Here
                  </span>

                  {/* Keyboard key picture: Windows 4-square key + R */}
                  <div className="inline-flex items-center gap-1.5">
                    <WindowsKey />
                    <span className="text-base font-extrabold text-amber-600 dark:text-amber-300">
                      +
                    </span>
                    <KeyCap>R</KeyCap>
                  </div>

                  <p className="text-[0.875rem] font-bold text-ink">
                    Press{" "}
                    <span className="text-amber-700 dark:text-amber-300">
                      the four-square key + R
                    </span>{" "}
                    together first, type{" "}
                    <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono font-extrabold text-slate-900 dark:bg-slate-900/90 dark:text-cyan-300">
                      inetcpl.cpl
                    </code>
                    , then follow Steps{" "}
                    <span className="text-amber-700 dark:text-amber-300">
                      1 → 2 → 3 → 4 → 5
                    </span>{" "}
                    below.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-amber-500/25 pt-2.5">
                <span className="text-[0.75rem] font-bold text-ink-soft">
                  Click to copy:
                </span>
                <CopyChip label="Command" value="inetcpl.cpl" />
                <CopyChip label="Address" value="proxydc.saildsp.co.in" />
                <CopyChip label="Port" value="3128" />
                <CopyChip
                  label="Exceptions"
                  value="10.*;128.*;www.dsp.com;*.saildsp.co.*"
                />
              </div>
            </div>

            {/* Dedicated Vertical Scroll Pane for Large Dialog Screenshots */}
            <div className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1">
              {zoomPanel}
              <div className="grid grid-cols-1 gap-4 pb-1 md:grid-cols-2 lg:grid-cols-3">
                {PROXY_STEPS.map((item) => (
                  <StepCard
                    key={item.step}
                    item={item}
                    isZoomed={isZoomed(item)}
                    onZoom={() => toggleZoom(item)}
                  />
                ))}
              </div>
            </div>
          </TabsContent>

          {/* ───────────── Mozilla Firefox ───────────── */}
          <TabsContent value="firefox" className="mt-0 flex min-h-0 flex-1 flex-col">
            <div className="mb-3.5 shrink-0 space-y-2.5 rounded-2xl border-2 border-orange-500/60 bg-gradient-to-r from-orange-500/14 via-amber-400/10 to-rose-500/10 p-3.5 dark:border-orange-400/55 dark:from-orange-500/16 dark:via-amber-950/30 dark:to-rose-950/25">
              <p className="text-[0.875rem] font-bold text-ink">
                Do <span className="text-rose-700 dark:text-rose-300">not</span>{" "}
                paste the Windows exceptions text into Firefox. Firefox reads a
                different format: items separated by{" "}
                <span className="text-orange-700 dark:text-orange-300">
                  commas
                </span>
                , with{" "}
                <code className="font-mono font-extrabold">10.0.0.0/8</code>{" "}
                instead of <code className="font-mono font-extrabold">10.*</code>
                . Use the text below.
              </p>
              <div className="flex flex-wrap items-center gap-2 border-t border-orange-500/25 pt-2.5">
                <span className="text-[0.75rem] font-bold text-ink-soft">
                  Click to copy:
                </span>
                <CopyChip label="HTTP Proxy" value="proxydc.saildsp.co.in" />
                <CopyChip label="Port" value="3128" />
                <CopyChip label="No proxy for" value={FIREFOX_NO_PROXY_VALUE} />
              </div>
            </div>

            <div className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1">
              {zoomPanel}
              <div className="grid grid-cols-1 items-start gap-4 pb-1 lg:grid-cols-2">
                {FIREFOX_STEPS.map((item) => (
                  <StepCard
                    key={item.step}
                    item={item}
                    natural
                    isZoomed={isZoomed(item)}
                    onZoom={() => toggleZoom(item)}
                    className={
                      item.step === 4
                        ? "lg:col-start-2 lg:row-span-3 lg:row-start-1"
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          </TabsContent>
        </TabsRoot>

        <DialogFooter className="mt-3 shrink-0 items-center justify-between gap-3 border-t border-line/60 pt-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3 py-1.5 text-[0.8125rem] font-semibold text-emerald-950 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
            <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
            {tab === "windows" ? (
              <span>
                Close all the dialog boxes sequentially by clicking the relevant{" "}
                <strong className="font-extrabold text-emerald-700 dark:text-emerald-300">
                  OK
                </strong>{" "}
                buttons.
              </span>
            ) : (
              <span>
                Click{" "}
                <strong className="font-extrabold text-emerald-700 dark:text-emerald-300">
                  OK
                </strong>
                , then close and reopen Firefox and try the page again.
              </span>
            )}
          </div>
          <DialogClose asChild>
            <Button type="button" variant="primary">
              Done Checking
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
