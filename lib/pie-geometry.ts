// lib/pie-geometry.ts
//
// HOW BIG THE PIE IS, worked out from the box it is drawn in (which is itself a share of the dashboard card, which is a share of the window), never from a fixed number.
// Everything is counted in rem and turned into pixels with the page's own root size, so on a big monitor (where the root size grows) the pie and its margins grow together.
// The pie takes the room the box leaves after three reserves: the side labels ("Medium: 9" sits beside the slice), the legend below, and a little air above and below. The radius is the smaller of what the width and the height allow.

/** Room kept at each side for the slice labels. */
export const LABEL_SIDE_REM = 4.9;
/** How far a slice's label sits outside the rim (the chart library's own gap is a fixed 20 px, so the label is placed here instead). */
export const LABEL_GAP_REM = 0.9;
/** Room kept at the top and bottom of the plot for the labels of top and bottom slices: the gap, half a line of text, and a little air. */
export const LABEL_VERTICAL_REM = 1.4;
/** The legend row under the pie. */
export const LEGEND_REM = 2.1;
/** The pie never gets smaller than this, however small the box. */
export const MIN_RADIUS_REM = 3;

/** The outer radius in pixels for a box `widthPx` by `heightPx`, when 1 rem is `remPx` pixels. */
export function pieRadiusPx(widthPx: number, heightPx: number, remPx: number): number {
  const byWidth = widthPx / 2 - LABEL_SIDE_REM * remPx;
  const byHeight = (heightPx - LEGEND_REM * remPx) / 2 - LABEL_VERTICAL_REM * remPx;
  return Math.max(MIN_RADIUS_REM * remPx, Math.min(byWidth, byHeight));
}

/** Where a slice's label goes: on the line from the centre through the middle of the slice, `LABEL_GAP_REM` outside the rim. `midAngleDeg` is the library's (counter-clockwise from the right). */
export function labelSpot(cx: number, cy: number, radiusPx: number, midAngleDeg: number, remPx: number): { x: number; y: number; anchor: "start" | "end" | "middle" } {
  const a = (-midAngleDeg * Math.PI) / 180;
  const d = radiusPx + LABEL_GAP_REM * remPx;
  const cos = Math.cos(a);
  return { x: cx + d * cos, y: cy + d * Math.sin(a), anchor: Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end" };
}
