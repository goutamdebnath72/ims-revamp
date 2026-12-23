// lib/warm-pictures.ts
//
// PICTURES ARE FETCHED BEFORE THEY ARE ASKED FOR (my request, 2026-12-21: the network diagrams were snappy, the other pictures lagged). One place, used by the guide windows (components/raise/shared/lazyModal.tsx) and the CCTV diagram.
// When the browser is idle, each address is asked for once with a low priority; the picture in the window is then the same answer, already there. An address is never asked twice. The Image objects are kept so the browser does not drop the answer before the window opens.
// (The six network diagrams are different: the server says "no-store" for them, so they are warmed by hidden <img> in components/raise/connectivity/NetworkPathKnowledge.tsx.) Browser only.

const kept = new Map<string, HTMLImageElement>();

/** Run `work` when the browser is idle (or soon after, where there is no idle callback). Returns the cancel function. */
export function whenIdle(work: () => void, fallbackMs = 1200): () => void {
  const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(work);
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(work, fallbackMs);
  return () => window.clearTimeout(id);
}

/** Ask for these pictures now (a window about to open, a neighbour of the open picture). */
export function warmPicturesNow(urls: readonly string[]): void {
  for (const url of urls) {
    if (!url || kept.has(url)) continue;
    const img = new window.Image();
    img.decoding = "async";
    img.fetchPriority = "low";
    img.src = url;
    kept.set(url, img);
  }
}

/** Ask for these pictures when the browser is idle. Returns the cancel function. */
export function warmPictures(urls: readonly string[]): () => void {
  return whenIdle(() => warmPicturesNow(urls));
}
