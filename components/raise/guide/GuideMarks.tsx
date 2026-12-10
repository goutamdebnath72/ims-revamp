"use client";

// components/raise/guide/GuideMarks.tsx
//
// The ONE style for "click here / look here" on a guide screenshot: a red rounded frame, plus a mouse pointer on it.
// The red tinge inside the frame and the white edge outside it follow the picture's base colour (GuideStep.base): a light picture gets both, a dark picture gets neither (the red line alone).
// Every guide gives its marks as data (GuideStep.marks, in the picture's own pixels) and the screenshot files stay clean, so to restyle all guides change only GUIDE_MARK_* below.
// The overlay measures where the picture really sits inside its box (it may be letterboxed by object-contain), so the marks stay on target at any size and when zoomed.

import * as React from "react";
import { cn } from "dsp-shared/cn";
import type { GuideBase, GuideMark } from "./types";

/** Frame: a crisp red line and NO glow (a red glow bled into the screenshot and was rejected). Red-600 reads on both the light and the dark screenshots. */
export const GUIDE_MARK_FRAME = "absolute border-[0.2rem] border-rose-600";
/** What goes with the frame, by the picture's base colour. Light picture: a soft red tinge and a thin white edge (the edge keeps the line apart from busy window content). Dark picture: nothing, only the red line. */
export const GUIDE_MARK_BASE: Record<GuideBase, string> = {
  light: "bg-rose-600/15 shadow-[0_0_0_0.15rem_rgb(255_255_255/0.92)]",
  dark: "bg-transparent",
};
export const GUIDE_MARK_RADIUS = "rounded-lg";
export const GUIDE_MARK_RADIUS_ROUND = "rounded-full";
/** Pointer size (rem). Pointer drawing is 13 x 21 units. */
const POINTER_WIDTH_REM = 1.5;
const POINTER_HEIGHT_REM = POINTER_WIDTH_REM * (21 / 13);
/** How far in from the frame's right edge the pointer tip sits, as a share of the frame width, and its limits in rem (so they follow the root font size like every other size here). */
const POINTER_INSET_SHARE = 0.2;
const POINTER_INSET_MIN_REM = 0.625;
const POINTER_INSET_MAX_REM = 2.25;
const POINTER_TOP_MAX_REM = 1.125;

function Pointer({ style }: { style: React.CSSProperties }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 13 21"
      className="absolute drop-shadow-[0_0.1rem_0.15rem_rgb(0_0_0/0.45)]"
      style={{ width: `${POINTER_WIDTH_REM}rem`, height: `${POINTER_HEIGHT_REM}rem`, ...style }}
    >
      <path
        d="M0.7 0.7 L0.7 17 L4.6 13.3 L7.2 19.6 L10 18.4 L7.4 12.2 L12.2 12.2 Z"
        fill="#fff"
        stroke="#111"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Put inside the box that holds the picture (position: relative). It fills that box and draws the marks of `marks`. */
export function GuideMarks({
  marks,
  imageWidth,
  imageHeight,
  base = "light",
}: {
  marks?: GuideMark[];
  imageWidth: number;
  imageHeight: number;
  /** Base colour of the picture; decides the tinge inside the frame. */
  base?: GuideBase;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [box, setBox] = React.useState<{ w: number; h: number; rem: number } | null>(null);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16 });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!marks?.length) return null;

  // object-contain: the picture is scaled by one factor and centred in the box.
  const scale = box ? Math.min(box.w / imageWidth, box.h / imageHeight) : 0;
  const offsetX = box ? (box.w - imageWidth * scale) / 2 : 0;
  const offsetY = box ? (box.h - imageHeight * scale) / 2 : 0;

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0">
      {box &&
        marks.map((m, i) => {
          const left = offsetX + m.x * scale;
          const top = offsetY + m.y * scale;
          const width = m.w * scale;
          const height = m.h * scale;
          const inset = Math.min(Math.max(width * POINTER_INSET_SHARE, POINTER_INSET_MIN_REM * box.rem), POINTER_INSET_MAX_REM * box.rem);
          return (
            <React.Fragment key={i}>
              <span
                className={cn(GUIDE_MARK_FRAME, GUIDE_MARK_BASE[base], m.round ? GUIDE_MARK_RADIUS_ROUND : GUIDE_MARK_RADIUS)}
                style={{ left, top, width, height }}
              />
              {m.pointer !== false && (
                <Pointer
                  style={{
                    left: left + width - inset,
                    top: top + Math.min(height * 0.5, POINTER_TOP_MAX_REM * box.rem),
                  }}
                />
              )}
            </React.Fragment>
          );
        })}
    </div>
  );
}
