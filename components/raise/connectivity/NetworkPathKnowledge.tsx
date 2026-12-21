"use client";

// components/raise/connectivity/NetworkPathKnowledge.tsx
//
// THE KNOWLEDGE BUTTON "HOW A USER PC IS CONNECTED TO THE SERVER" and its window (my request, 2026-12-19). Admin and sup-admin only: the Network self-check shows it only when it is given isAdmin, and the picture itself is served only to those two roles
// (app/api/knowledge/network-path/route.ts). The words are in lib/network-path-knowledge.ts, the drawing in lib/network-path-diagram.ts. A click on a picture enlarges it (dsp-shared PictureModal), and in the enlarged view the six pictures are one series: arrows left and right (and the keys) go to the one before and after. All sizes are rem.

import * as React from "react";
import { Network, Sparkles, ZoomIn } from "lucide-react";
import { PictureModal } from "dsp-shared/PictureModal";
import { usePictureSeries } from "dsp-shared/pictureSeries";
import { CAPTURE_NOTICE, useCaptureShield } from "dsp-shared/captureShield";
import { Button, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from "@/components/ui";
import { NETWORK_PICTURE_SIZE } from "@/lib/network-path-diagram";
import { NETWORK_PATH_LEAD, NETWORK_PATH_NOTE, NETWORK_PATH_POINTS, NETWORK_PATH_TITLE, NETWORK_PICTURES, type NetworkPicturePart } from "@/lib/network-path-knowledge";

const urlOf = (part: NetworkPicturePart) => `/api/knowledge/network-path?part=${part}`;
const POINT_TONES = ["from-sky-500/14 border-sky-500/40", "from-amber-500/16 border-amber-500/45", "from-emerald-500/14 border-emerald-500/40", "from-violet-500/16 border-violet-500/45"] as const;

export function NetworkPathKnowledge() {
  const [open, setOpen] = React.useState(false);
  // the six pictures are one series in the enlarged view: a round left and right arrow beside the picture, the keys ← →, and "2 / 6" (my request, 2026-12-19)
  const series = usePictureSeries(NETWORK_PICTURES);
  const shown = series.item;
  // while this window is open the pictures in it hide themselves when the window is not the active one, on a screenshot shortcut and while printing (the enlarged view does the same inside PictureModal)
  const covered = useCaptureShield(open);

  // THE SIX PICTURES ARE FETCHED BEFORE THE WINDOW IS OPENED (my request, 2026-12-21: the window first showed only words, the pictures came a few moments later). Each picture is an answer of the server that checks the role first, and the server says "no-store", so the browser keeps none of them on disk;
  // but inside one page the browser asks for the same address only once. So, when the browser is idle after the button has appeared, six hidden pictures are put on the page: they ask once, and the pictures in the window (and in the enlarged view) are then the same answers, shown at once.
  const [warm, setWarm] = React.useState(false);
  React.useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setWarm(true));
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setWarm(true), 1200);
    return () => window.clearTimeout(id);
  }, []);

  // the pictures either side of the open one are fetched ahead, so a step of the arrows shows at once
  React.useEffect(() => {
    if (!series.isOpen) return;
    [NETWORK_PICTURES[series.index - 1], NETWORK_PICTURES[series.index + 1]].forEach((pic) => {
      if (pic) new window.Image().src = urlOf(pic.part);
    });
  }, [series.isOpen, series.index]);

  return (
    <>
      {warm && (
        <div hidden aria-hidden>
          {NETWORK_PICTURES.map((pic) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={pic.part} src={urlOf(pic.part)} alt="" width={NETWORK_PICTURE_SIZE.width} height={NETWORK_PICTURE_SIZE.height} />
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="press flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-sky-500 via-indigo-500 to-violet-600 px-4 py-2.5 text-[0.8125rem] font-extrabold text-white shadow-[0_0.5rem_1.25rem_-0.5rem_rgb(99_102_241/0.7)] transition hover:brightness-110"
      >
        <Network className="size-4.5" aria-hidden />
        How a user PC is connected to the server (Knowledge)
      </button>

      <DialogRoot open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[94dvh] w-[min(80rem,calc(100vw-1.5rem))] flex-col overflow-hidden p-5 sm:p-6">
          <DialogHeader className="mb-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-sky-500 to-violet-600 text-white shadow-md">
                <Network className="size-5" aria-hidden />
              </span>
              <div>
                <DialogTitle className="text-xl sm:text-2xl">{NETWORK_PATH_TITLE}</DialogTitle>
                <DialogDescription>{NETWORK_PATH_LEAD}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
            {NETWORK_PICTURES.map((pic, i) => (
              <section key={pic.part} className="space-y-2">
                <h3 className="text-base font-extrabold text-ink sm:text-lg">{pic.title}</h3>
                <button
                  type="button"
                  onClick={() => series.openAt(i)}
                  aria-label={`Enlarge: ${pic.title}`}
                  className="group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-white shadow-[0_0.75rem_2rem_-1rem_rgb(0_0_0/0.55)]"
                >
                  {covered ? (
                    <span className="grid aspect-[2400/1320] w-full place-items-center bg-slate-900 p-6 text-center text-sm font-bold text-white">{CAPTURE_NOTICE}</span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={urlOf(pic.part)} alt={pic.alt} width={NETWORK_PICTURE_SIZE.width} height={NETWORK_PICTURE_SIZE.height} decoding="async" className="block h-auto w-full" />
                  )}
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1 text-[0.75rem] font-bold text-white opacity-90 transition group-hover:opacity-100">
                    <ZoomIn className="size-3.5" aria-hidden /> Click to enlarge
                  </span>
                </button>
              </section>
            ))}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {NETWORK_PATH_POINTS.map((p, i) => (
                <div key={p.title} className={`rounded-2xl border bg-linear-to-br to-transparent p-3.5 ${POINT_TONES[i % POINT_TONES.length]}`}>
                  <p className="flex items-center gap-2 text-sm font-extrabold text-ink"><Sparkles className="size-4 shrink-0 text-amber-500" aria-hidden />{p.title}</p>
                  <p className="mt-1 text-[0.8125rem] leading-snug text-ink-soft">{p.text}</p>
                </div>
              ))}
            </div>
            <p className="text-xs font-semibold text-ink-soft">{NETWORK_PATH_NOTE}</p>
          </div>

          <DialogFooter className="mt-3 shrink-0 justify-end border-t border-line/60 pt-3">
            <DialogClose asChild>
              <Button type="button" variant="primary">Got it</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>

      {shown && (
        <PictureModal open={series.isOpen} onOpenChange={(o) => { if (!o) series.close(); }} series={series.modalSeries} width={NETWORK_PICTURE_SIZE.width} height={NETWORK_PICTURE_SIZE.height} title={shown.title}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlOf(shown.part)} alt={shown.alt} className="h-full w-full bg-white object-contain" />
        </PictureModal>
      )}
    </>
  );
}
