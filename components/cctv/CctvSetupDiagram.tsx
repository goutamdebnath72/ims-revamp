"use client";

// components/cctv/CctvSetupDiagram.tsx
//
// THE ONE PLACE the CCTV setup diagram is shown, wherever the app needs it: the picture of how a camera view reaches a screen at DSP (cameras -> DVR -> a TV or monitor on a video cable, or the LAN -> a PC), with who looks after which part and the power check.
// It is a small card (the picture's thumbnail and a line about it). A click on the picture opens it ENLARGED in the shared dsp-shared PictureModal, like every other picture of the app; a second click closes it.
// Used by: the CCTV self-check on the Raise page (components/raise/cctv/CctvTroubleshooter.tsx) and the incident page for a CCTV incident (components/incident/details/DetailsPanel.tsx), which the administrator and the super administrator see too.
// THE ENLARGED VIEW IS QUICK (my request, 2026-12-21): the small picture is a light copy made by Next; once it is on the screen the big file (750 KB) is fetched when the browser is idle, so a click shows it at once.
// Another place that needs it only writes <CctvSetupDiagram />. The file is public/images/cctv-guide/dsp-cctv-dvr-setup.jpg; to change the picture replace it and, if its size changed, CCTV_SETUP_DIAGRAM.
//
// THE DIAGRAM MUST NOT LEAVE THE APP (owner, 2026-12-10). There is deliberately NO PDF of it and no download link. The picture is a guarded picture like every picture of the apps (dsp-shared pictureGuard / ImageGuard: no right-click menu, no drag, its file cannot be opened on its own or saved,
// and "Print / Save as PDF" leaves it out). On top of that it hides itself (dsp-shared captureShield) when the window is no longer the active one, when a screenshot shortcut is pressed, and while printing. What no web page can do is stop a photograph of the screen.

import * as React from "react";
import Image from "next/image";
import { Maximize2, ShieldOff } from "lucide-react";
import { PictureModal } from "dsp-shared/PictureModal";
import { CAPTURE_NOTICE, useCaptureShield } from "dsp-shared/captureShield";
import { cn } from "dsp-shared/cn";
import { warmPictures } from "@/lib/warm-pictures";

export const CCTV_SETUP_DIAGRAM = {
  jpg: "/images/cctv-guide/dsp-cctv-dvr-setup.jpg",
  width: 2383,
  height: 1684,
  title: "How a CCTV picture reaches the screen: the DVR setup at DSP",
  alt: "Diagram of the DSP CCTV setup: camera cables to the back of the DVR; the DVR's video cable to a TV or monitor in the room, and its LAN cable through the network switch to PCs that open it with viewer software; with the power check and the team that looks at each kind of fault",
} as const;

/** What stands in the diagram's place while it is hidden. Fills the box it is put in. */
function Covered({ compact }: { compact?: boolean }) {
  return (
    <div role="status" data-capture-covered className="absolute inset-0 z-10 grid place-items-center bg-slate-900 p-3 text-center text-slate-100">
      <div className="max-w-md space-y-1.5">
        <ShieldOff className={cn("mx-auto", compact ? "size-5" : "size-9")} />
        <p className={cn("font-bold leading-snug", compact ? "text-[0.6875rem]" : "text-base")}>{compact ? "Diagram hidden" : CAPTURE_NOTICE}</p>
      </div>
    </div>
  );
}

export function CctvSetupDiagram({ className }: { className?: string }) {
  const [open, setOpen] = React.useState(false);
  const covered = useCaptureShield();
  const d = CCTV_SETUP_DIAGRAM;
  return (
    <div className={cn("@container", className)}>
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-500/25 bg-white/70 p-3 @md:flex-row @md:items-center dark:border-sky-400/25 dark:bg-white/[0.04]">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Enlarge the CCTV setup diagram"
          data-photo="cctv-diagram"
          className="group relative block w-full shrink-0 cursor-zoom-in overflow-hidden rounded-xl ring-1 ring-line transition hover:ring-primary-500/60 @md:w-60"
        >
          <Image src={d.jpg} alt={d.alt} width={d.width} height={d.height} sizes="15rem" onLoad={() => void warmPictures([d.jpg])} className={cn("h-auto w-full", covered && "invisible")} />
          {covered ? (
            <Covered compact />
          ) : (
            <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-slate-900/75 py-1 text-[0.6875rem] font-bold text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
              <Maximize2 className="size-3" /> Click to enlarge
            </span>
          )}
        </button>
        <div className="min-w-0 space-y-1.5 text-[0.75rem] leading-relaxed text-ink-soft">
          <p className="text-[0.8125rem] font-bold text-ink">How the CCTV setup works</p>
          <p>
            Cameras &rarr; DVR &rarr; a TV or monitor on a video cable (no network), or the LAN &rarr; a PC. The picture also shows the power check and which team looks at which fault. Click it to see it large.
          </p>
          <p className="flex items-start gap-1.5 text-[0.6875rem] text-ink-soft">
            <ShieldOff className="mt-0.5 size-3 shrink-0" />
            For viewing in IMS only. Downloading, printing and screenshots of it are not permitted.
          </p>
        </div>
      </div>
      <PictureModal open={open} onOpenChange={setOpen} width={d.width} height={d.height} title={d.title}>
        <Image src={d.jpg} alt={d.alt} width={d.width} height={d.height} unoptimized className={cn("h-full w-full object-contain", covered && "invisible")} />
        {covered && <Covered />}
      </PictureModal>
    </div>
  );
}
