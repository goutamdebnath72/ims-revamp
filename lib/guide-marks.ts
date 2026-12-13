// lib/guide-marks.ts
//
// THE RED MARKS OF THE SAP GUI PICTURES, read from the one file lib/guide-marks.json (also read by scripts/sap-gui-guides/build.mjs for the PDF guides). A mark is corrected there once and is right in the PDF and in the pop-up.
// Each mark is the frame around one element, centred on it with the same gap on every side (the rule is written in the file). The pop-ups draw them with GuideMarks.tsx; the PDFs draw the same look in build.mjs.

import data from "./guide-marks.json" with { type: "json" };
import type { GuideMark } from "@/components/raise/guide/types";

interface PictureMarks {
  w: number;
  h: number;
  /** "dark" for a dark-mode screenshot (the pop-ups then draw the mark without a tint). */
  base?: "dark";
  marks: GuideMark[];
}

const PICTURES = data.pictures as Record<string, PictureMarks>;

export function guidePicture(key: string): PictureMarks {
  const p = PICTURES[key];
  if (!p) throw new Error(`No marks for the picture ${key} in lib/guide-marks.json`);
  return p;
}

/** The marks of one picture (key as in lib/guide-marks.json), optionally only the ones at these places. */
export function guideMarks(key: string, only?: number[]): GuideMark[] {
  const { marks } = guidePicture(key);
  return only ? only.map((i) => marks[i]) : marks;
}

/** Everything a pop-up step needs of one picture: where it is served from (public/images/sap-gui-guide/<key>.jpg, the same file as scripts/sap-gui-guides/images/<key>.jpg; a test keeps both equal), its size, its base colour and its marks. */
export function guideImage(key: string, only?: number[]) {
  const p = guidePicture(key);
  return { imageSrc: `/images/sap-gui-guide/${key}.jpg`, imageWidth: p.w, imageHeight: p.h, base: p.base, marks: guideMarks(key, only) };
}
