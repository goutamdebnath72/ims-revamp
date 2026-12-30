"use client";

// components/raise/sapgui/GuidePdfModal.tsx
//
// THE INSTALLATION GUIDE (PDF) READ INSIDE THE PAGE, in a pop-up above everything, with a ZOOM the person controls: minus and plus, a percentage list (25% to 400%), "Fit width", and Ctrl + mouse wheel. The pages are drawn by pdf.js (crisp at any zoom, loaded only when the pop-up is opened).
// A SCREENSHOT IN THE GUIDE ENLARGES ON A CLICK (the owner, 2026-12-13): lib/pdf-pictures.ts finds where each screenshot sits on the page, a click area is laid over it, and a click opens that part of the page, drawn sharp, in the shared PictureModal (always in its own aspect ratio; a click on it again, the cross or Escape returns to the guide).
// The file is /api/sap-gui/guide/<version> (signed-in people only). A "Download PDF" link is always there.
// Zoom 100% is the real size of a printed A4 page on screen (as in every PDF reader); it follows the app's one scale (rem), so it looks the same on every monitor. Only the pages near the screen are drawn (a page at 400% would need a lot of memory), the others are blank until they come near.

import * as React from "react";
import { BookOpenText, Download, Maximize2, Minus, Plus, TriangleAlert } from "lucide-react";
import type { PDFDocumentProxy, PDFDocumentLoadingTask, RenderTask } from "pdfjs-dist";
import { Button, DialogContent, DialogDescription, DialogRoot, DialogTitle } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { PictureModal } from "dsp-shared/PictureModal";
import { findPictureRects, type PdfOps, type PdfPictureRect } from "@/lib/pdf-pictures";
import { Spinner } from "dsp-shared/Spinner";

/** The zoom list, in percent. 100% = a printed A4 page at its real size. */
export const ZOOM_STEPS = [25, 50, 75, 100, 125, 150, 175, 200, 250, 300, 400] as const;
const ZOOM_MIN = ZOOM_STEPS[0];
const ZOOM_MAX = ZOOM_STEPS[ZOOM_STEPS.length - 1];
/** The zoom the guide opens at (the owner, 2026-12-13). On a screen too narrow for it, the page is fitted to the width instead, so nothing is cut off. */
export const DEFAULT_ZOOM = 125;
/** One PDF point is 1/72 inch; a CSS inch is 96 units: 100% = 4/3 units per point. Units are written in rem (16 units = 1 rem at the base size) so the zoom follows the app's one scale. */
const REM_PER_POINT_AT_100 = 4 / 3 / 16;
/** The most pixels one drawn page may have (memory): above it the picture is drawn a little less sharp instead. */
const MAX_CANVAS_PIXELS = 24_000_000;

const clampZoom = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z)));
export const nextZoom = (z: number, dir: 1 | -1): number => {
  if (dir === 1) return ZOOM_STEPS.find((s) => s > z) ?? ZOOM_MAX;
  return [...ZOOM_STEPS].reverse().find((s) => s < z) ?? ZOOM_MIN;
};

interface PageSize {
  w: number;
  h: number;
}

function PdfPage({ doc, pageNumber, size, remPerPoint, root, onEnlarge }: { doc: PDFDocumentProxy; pageNumber: number; size: PageSize; remPerPoint: number; root: HTMLElement | null; onEnlarge: (pageNumber: number, rect: PdfPictureRect) => void }) {
  const boxRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [near, setNear] = React.useState(pageNumber <= 2);
  const [pictures, setPictures] = React.useState<PdfPictureRect[] | null>(null);

  React.useEffect(() => {
    const el = boxRef.current;
    if (!el || !root) return;
    const io = new IntersectionObserver((entries) => setNear(entries.some((e) => e.isIntersecting)), { root, rootMargin: "60% 0%" });
    io.observe(el);
    return () => io.disconnect();
  }, [root]);

  // where the screenshots of this page are (once, when the page comes near the screen)
  React.useEffect(() => {
    if (!near || pictures !== null) return;
    let cancelled = false;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      const list = await (await doc.getPage(pageNumber)).getOperatorList();
      if (!cancelled) setPictures(findPictureRects(list.fnArray, list.argsArray, pdfjs.OPS as unknown as PdfOps, size.h));
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [near, pictures, doc, pageNumber, size.h]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!near) {
      canvas.width = 1;
      canvas.height = 1;
      return;
    }
    let task: RenderTask | null = null;
    let cancelled = false;
    (async () => {
      const page = await doc.getPage(pageNumber);
      if (cancelled) return;
      const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const cssScale = remPerPoint * rootPx; // css units per point
      let ratio = Math.max(1, window.devicePixelRatio || 1);
      const cssW = size.w * cssScale;
      const cssH = size.h * cssScale;
      if (cssW * cssH * ratio * ratio > MAX_CANVAS_PIXELS) ratio = Math.max(1, Math.sqrt(MAX_CANVAS_PIXELS / (cssW * cssH)));
      const viewport = page.getViewport({ scale: cssScale * ratio });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      task = page.render({ canvasContext: ctx, canvas, viewport });
      await task.promise.catch(() => undefined);
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, pageNumber, near, remPerPoint, size.w, size.h]);

  return (
    <div ref={boxRef} data-pdf-page={pageNumber} className="relative mx-auto mb-4 overflow-hidden rounded-lg bg-white shadow-[0_0.5rem_1.5rem_-0.5rem_rgb(0_0_0/0.35)] ring-1 ring-black/10" style={{ width: `${size.w * remPerPoint}rem`, height: `${size.h * remPerPoint}rem` }}>
      <canvas ref={canvasRef} className="block size-full" aria-label={`Page ${pageNumber}`} />
      {(pictures ?? []).map((r, i) => (
        <button
          key={i}
          type="button"
          aria-label="Enlarge the picture"
          title="Click to enlarge"
          onClick={() => onEnlarge(pageNumber, r)}
          className="absolute cursor-zoom-in rounded-md transition hover:bg-sky-500/10 hover:ring-2 hover:ring-sky-500/70 focus-visible:outline-2 focus-visible:outline-primary-500"
          style={{ left: `${r.x * remPerPoint}rem`, top: `${r.y * remPerPoint}rem`, width: `${r.w * remPerPoint}rem`, height: `${r.h * remPerPoint}rem` }}
        />
      ))}
    </div>
  );
}

/** The part of a page that is enlarged: the picture plus a small margin (the red mouse pointer may stick out a little), kept inside the page. In PDF points from the top-left corner. */
const ENLARGE_MARGIN = 8;
export function enlargedRegion(r: PdfPictureRect, page: PageSize) {
  const x = Math.max(0, r.x - ENLARGE_MARGIN);
  const y = Math.max(0, r.y - ENLARGE_MARGIN);
  const w = Math.min(page.w, r.x + r.w + ENLARGE_MARGIN) - x;
  const h = Math.min(page.h, r.y + r.h + ENLARGE_MARGIN) - y;
  return { x, y, w, h };
}

/** A part of a page drawn sharp for the enlarged view: it fills its box (the box has the part's own aspect ratio), so nothing is stretched. */
function PdfRegion({ doc, pageNumber, region }: { doc: PDFDocumentProxy; pageNumber: number; region: { x: number; y: number; w: number; h: number } }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let task: RenderTask | null = null;
    let cancelled = false;
    (async () => {
      const page = await doc.getPage(pageNumber);
      if (cancelled) return;
      const scale = Math.min(8, 2800 / region.w);
      const viewport = page.getViewport({ scale, offsetX: -region.x * scale, offsetY: -region.y * scale });
      canvas.width = Math.max(1, Math.ceil(region.w * scale));
      canvas.height = Math.max(1, Math.ceil(region.h * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      task = page.render({ canvasContext: ctx, canvas, viewport });
      await task.promise.catch(() => undefined);
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, pageNumber, region.x, region.y, region.w, region.h]);
  return <canvas ref={canvasRef} className="block size-full bg-white" aria-label="The enlarged picture" />;
}

/** The enlarged view of one screenshot (dsp-shared PictureModal): as large as the screen allows, always in its own aspect ratio; a click on it again, the cross or Escape closes it and the guide is where it was. The size given is the stored image's own pixel size (it limits how far a small picture is enlarged). */
function EnlargedPicture({ doc, pageNumber, rect, page, pages, onClose }: { doc: PDFDocumentProxy; pageNumber: number; rect: PdfPictureRect; page: PageSize; pages: number; onClose: () => void }) {
  const region = enlargedRegion(rect, page);
  const pixelsPerPoint = rect.px / rect.w;
  return (
    <PictureModal
      open
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      width={Math.round(region.w * pixelsPerPoint)}
      height={Math.round(region.h * pixelsPerPoint)}
      maxScale={3}
      title={`Guide, page ${pageNumber} of ${pages}`}
    >
      <PdfRegion doc={doc} pageNumber={pageNumber} region={region} />
    </PictureModal>
  );
}

export interface GuidePdfModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Address of the PDF (inline). */
  src: string;
  /** Address of the same file as a download. */
  downloadHref: string;
  title: string;
}

export function GuidePdfModal({ open, onOpenChange, src, downloadHref, title }: GuidePdfModalProps) {
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const [scrollEl, setScrollEl] = React.useState<HTMLDivElement | null>(null);
  const [doc, setDoc] = React.useState<PDFDocumentProxy | null>(null);
  const [sizes, setSizes] = React.useState<PageSize[]>([]);
  const [failed, setFailed] = React.useState(false);
  const [zoom, setZoom] = React.useState<number>(DEFAULT_ZOOM);
  const [page, setPage] = React.useState(1);
  const [enlarged, setEnlarged] = React.useState<{ pageNumber: number; rect: PdfPictureRect } | null>(null);
  const fitDone = React.useRef(false);
  const keepRatio = React.useRef<number | null>(null);

  const setScrollNode = React.useCallback((node: HTMLDivElement | null) => {
    scrollRef.current = node;
    setScrollEl(node);
  }, []);

  // load the file (only while the pop-up is open)
  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let task: PDFDocumentLoadingTask | null = null;
    setFailed(false);
    setDoc(null);
    setSizes([]);
    fitDone.current = false;
    setPage(1);
    setEnlarged(null);
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        task = pdfjs.getDocument({ url: src, withCredentials: true });
        const d = await task.promise;
        if (cancelled) return;
        const all: PageSize[] = [];
        for (let i = 1; i <= d.numPages; i++) {
          const v = (await d.getPage(i)).getViewport({ scale: 1 });
          all.push({ w: v.width, h: v.height });
        }
        if (cancelled) return;
        setSizes(all);
        setDoc(d);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      void task?.destroy();
    };
  }, [open, src]);

  // fit the page to the width of the pop-up, but not above `cap` percent (the first zoom is DEFAULT_ZOOM, the "Fit width" button allows up to 150%)
  const fitWidth = React.useCallback((cap = 150) => {
    const el = scrollRef.current;
    if (!el || sizes.length === 0) return;
    const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const availableRem = (el.clientWidth - 2 * 1.5 * rootPx) / rootPx;
    const fitPercent = (availableRem / (sizes[0].w * REM_PER_POINT_AT_100)) * 100;
    setZoom(clampZoom(Math.min(cap, fitPercent)));
  }, [sizes]);
  React.useEffect(() => {
    if (doc && sizes.length && scrollEl && !fitDone.current) {
      fitDone.current = true;
      fitWidth(DEFAULT_ZOOM);
    }
  }, [doc, sizes, scrollEl, fitWidth]);

  const changeZoom = React.useCallback((next: number) => {
    const el = scrollRef.current;
    if (el && el.scrollHeight > 0) keepRatio.current = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    setZoom(clampZoom(next));
  }, []);
  // after a zoom the same part of the guide stays in the middle of the screen
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && keepRatio.current !== null) {
      el.scrollTop = keepRatio.current * el.scrollHeight - el.clientHeight / 2;
      keepRatio.current = null;
    }
  }, [zoom]);

  // Ctrl (or Cmd) + mouse wheel zooms, as in a PDF reader
  React.useEffect(() => {
    const el = scrollEl;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      changeZoom(nextZoom(zoom, e.deltaY < 0 ? 1 : -1));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [scrollEl, zoom, changeZoom]);

  // which page is in view
  const onScroll = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const mid = el.getBoundingClientRect().top + el.clientHeight / 3;
    let current = 1;
    el.querySelectorAll<HTMLElement>("[data-pdf-page]").forEach((p) => {
      if (p.getBoundingClientRect().top <= mid) current = Number(p.dataset.pdfPage);
    });
    setPage(current);
  }, []);

  const remPerPoint = (zoom / 100) * REM_PER_POINT_AT_100;
  const zoomOptions = ZOOM_STEPS.includes(zoom as (typeof ZOOM_STEPS)[number]) ? [...ZOOM_STEPS] : [...ZOOM_STEPS, zoom].sort((a, b) => a - b);

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent frameClassName="z-[90]" className="flex h-[94dvh] max-h-[94dvh] w-[min(80rem,calc(100vw-1rem))] flex-col gap-0 overflow-hidden p-0 sm:p-0">
        <div className="flex min-h-[4.25rem] shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-panel/80 py-2.5 pl-3.5 pr-16">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300">
            <BookOpenText className="size-5" aria-hidden />
          </span>
          <div className="min-w-[9rem] flex-1">
            <DialogTitle className="truncate text-base sm:text-lg">{title}</DialogTitle>
            <DialogDescription className="hidden text-[0.75rem] sm:block">Zoom with the buttons, the list, or Ctrl + mouse wheel. Click a picture to enlarge it.</DialogDescription>
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Zoom">
            <Button type="button" size="sm" variant="outline" aria-label="Zoom out" disabled={zoom <= ZOOM_MIN} onClick={() => changeZoom(nextZoom(zoom, -1))}>
              <Minus className="size-4" />
            </Button>
            <label className="sr-only" htmlFor="guide-zoom">
              Zoom percent
            </label>
            <select
              id="guide-zoom"
              value={zoom}
              onChange={(e) => changeZoom(Number(e.target.value))}
              className="h-9 cursor-pointer rounded-xl border border-line bg-card-solid px-2 text-[0.8125rem] font-bold tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-primary-500"
            >
              {zoomOptions.map((z) => (
                <option key={z} value={z}>
                  {z}%
                </option>
              ))}
            </select>
            <Button type="button" size="sm" variant="outline" aria-label="Zoom in" disabled={zoom >= ZOOM_MAX} onClick={() => changeZoom(nextZoom(zoom, 1))}>
              <Plus className="size-4" />
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => changeZoom(100)} className="hidden sm:inline-flex">
              100%
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => { keepRatio.current = null; fitWidth(); }} className="gap-1.5">
              <Maximize2 className="size-3.5" aria-hidden />
              <span className="hidden sm:inline">Fit width</span>
              <span className="sr-only sm:hidden">Fit width</span>
            </Button>
          </div>

          <span className="hidden text-[0.75rem] font-semibold tabular-nums text-ink-soft md:inline" aria-live="polite">
            {sizes.length > 0 ? `Page ${page} of ${sizes.length}` : ""}
          </span>
          <a href={downloadHref} className="press inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-card-solid px-3 text-[0.8125rem] font-bold text-ink transition hover:bg-primary-500/10 focus-visible:outline-2 focus-visible:outline-primary-500">
            <Download className="size-4" aria-hidden />
            <span className="hidden sm:inline">Download PDF</span>
            <span className="sr-only sm:hidden">Download PDF</span>
          </a>
        </div>

        <div ref={setScrollNode} onScroll={onScroll} className="min-h-0 flex-1 overflow-auto bg-slate-200/70 p-[1.5rem] dark:bg-black/40" tabIndex={0} aria-label={title}>
          {failed ? (
            <div role="alert" className="mx-auto mt-10 flex max-w-md flex-col items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center text-[0.875rem] font-semibold text-ink">
              <TriangleAlert className="size-8 text-rose-600 dark:text-rose-300" aria-hidden />
              <p>The guide could not be shown here. You can download it and open it on your PC.</p>
              <a href={downloadHref} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary-600 px-4 text-[0.8125rem] font-bold text-white">
                <Download className="size-4" aria-hidden /> Download PDF
              </a>
            </div>
          ) : !doc ? (
            <div className="mx-auto mt-16 flex items-center justify-center gap-2 text-[0.875rem] font-semibold text-ink-soft" role="status">
              <Spinner className="size-5" /> Opening the guide...
            </div>
          ) : (
            <div className={cn("min-w-fit")}>
              {sizes.map((size, i) => (
                <PdfPage key={i} doc={doc} pageNumber={i + 1} size={size} remPerPoint={remPerPoint} root={scrollEl} onEnlarge={(pageNumber, rect) => setEnlarged({ pageNumber, rect })} />
              ))}
            </div>
          )}
        </div>
        {enlarged && doc && sizes[enlarged.pageNumber - 1] && (
          <EnlargedPicture doc={doc} pageNumber={enlarged.pageNumber} rect={enlarged.rect} page={sizes[enlarged.pageNumber - 1]} pages={sizes.length} onClose={() => setEnlarged(null)} />
        )}
      </DialogContent>
    </DialogRoot>
  );
}
