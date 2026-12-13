// lib/pdf-pictures.ts
//
// WHERE THE SCREENSHOTS ARE ON A PAGE OF A GUIDE PDF (so the guide viewer can enlarge one when it is clicked, the owner, 2026-12-13).
// A PDF page is a list of drawing steps (the "operator list" of pdf.js). A picture is drawn by a "paint image" step after the steps that move and scale the unit square into place; I follow those steps and note where each image lands. Pure data in, pure data out: no screen and no pdf.js import here (the caller gives pdf.js's own step numbers), so it is tested on the real guides.
//
// Chrome draws the soft shadows, the round number badges and the icons of the guides as images too, always at the printer's resolution of 300 dpi, i.e. 300 / 72 = 4.1667 image pixels per PDF point. A real screenshot is stored at its own pixels, so its ratio is far from that. That is how the two are told apart.

/** The step numbers of pdf.js (pdfjs.OPS) that this module needs. */
export interface PdfOps {
  save: number;
  restore: number;
  transform: number;
  paintImageXObject: number;
  paintFormXObjectBegin: number;
  paintFormXObjectEnd: number;
}

/** One picture on a page: where it is in PDF points, from the TOP-left corner of the page, and its own pixel size. */
export interface PdfPictureRect {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The pixel size of the stored image (its real resolution). */
  px: number;
  py: number;
}

/** Chrome's printing resolution in image pixels per PDF point (300 dpi / 72). */
export const PRINT_PIXELS_PER_POINT = 300 / 72;
/** A picture this close to the printing resolution is a shadow, badge or icon, not a screenshot. */
const PRINT_RATIO_TOLERANCE = 0.12;
/** Smaller than this (in points) is an icon, not a picture worth enlarging. */
const MIN_WIDTH = 60;
const MIN_HEIGHT = 20;

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

/** The screenshots of one page. `pageHeight` (points) turns the PDF's bottom-up y into a top-down y. */
export function findPictureRects(fnArray: ArrayLike<number>, argsArray: ArrayLike<unknown>, ops: PdfOps, pageHeight: number): PdfPictureRect[] {
  let ctm: Matrix = IDENTITY;
  const stack: Matrix[] = [];
  const found: PdfPictureRect[] = [];
  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i];
    const args = argsArray[i] as unknown[] | null;
    if (fn === ops.save) stack.push(ctm);
    else if (fn === ops.restore) ctm = stack.pop() ?? IDENTITY;
    else if (fn === ops.transform) ctm = multiply(ctm, args as Matrix);
    else if (fn === ops.paintFormXObjectBegin) {
      stack.push(ctm);
      if (Array.isArray(args) && Array.isArray(args[0])) ctm = multiply(ctm, args[0] as Matrix);
    } else if (fn === ops.paintFormXObjectEnd) ctm = stack.pop() ?? IDENTITY;
    else if (fn === ops.paintImageXObject && Array.isArray(args)) {
      const px = Number(args[1]);
      const py = Number(args[2]);
      const xs = [ctm[4], ctm[0] + ctm[4], ctm[2] + ctm[4], ctm[0] + ctm[2] + ctm[4]];
      const ys = [ctm[5], ctm[1] + ctm[5], ctm[3] + ctm[5], ctm[1] + ctm[3] + ctm[5]];
      const w = Math.max(...xs) - Math.min(...xs);
      const h = Math.max(...ys) - Math.min(...ys);
      if (!(px > 0 && py > 0) || w < MIN_WIDTH || h < MIN_HEIGHT) continue;
      if (Math.abs(px / w - PRINT_PIXELS_PER_POINT) <= PRINT_RATIO_TOLERANCE) continue;
      found.push({ x: Math.min(...xs), y: pageHeight - Math.max(...ys), w, h, px, py });
    }
  }
  return found;
}
