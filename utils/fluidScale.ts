// utils/fluidScale.ts

// Define the viewport width range for scaling.
// You can adjust these values to target different screen sizes.
const VW_MIN = 1366; // ~14" laptop widths
const VW_MAX = 1920; // ~24" desktop widths

/**
 * Calculates a fluid pixel value that scales between a min and max.
 */
export function fluidPx(minPx: number, maxPx: number): string {
  const m = ((maxPx - minPx) / (VW_MAX - VW_MIN)) * 100;
  const b = minPx - (m * VW_MIN) / 100;
  return `clamp(${minPx}px, calc(${b}px + ${m}vw), ${maxPx}px)`;
}

/**
 * Calculates a fluid rem value that scales between a min and max.
 */
export function fluidRem(minRem: number, maxRem: number): string {
  const minPx = minRem * 16;
  const maxPx = maxRem * 16;
  const m = ((maxPx - minPx) / (VW_MAX - VW_MIN)) * 100;
  const b = minPx - (m * VW_MIN) / 100;
  return `clamp(${minRem}rem, calc(${(b / 16).toFixed(4)}rem + ${m}vw), ${maxRem}rem)`;
}

/**
 * Calculates a fluid em value that scales between a min and max.
 */
export function fluidEm(minEm: number, maxEm: number): string {
  const minPx = minEm * 16;
  const maxPx = maxEm * 16;
  const m = ((maxPx - minPx) / (VW_MAX - VW_MIN)) * 100;
  const b = minPx - (m * VW_MIN) / 100;
  return `clamp(${minEm}em, calc(${(b / 16).toFixed(4)}em + ${m}vw), ${maxEm}em)`;
}
