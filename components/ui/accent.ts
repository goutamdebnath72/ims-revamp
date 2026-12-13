// components/ui/accent.ts
//
// THE ACCENT COLOUR, written once (the owner, 2026-12-13: "make the colours modular and uniform"). A calm burnt orange (the --color-accent-* tokens in app/globals.css) for things the person must not miss and must act on:
// a DOWNLOAD button, the number to RING. Anything of that kind takes its classes from here, so a change of this colour is one change in globals.css. (Warnings keep their own amber tone in Alert and Badge: that one says "be careful", this one says "do this".)
// The classes are full strings so Tailwind finds them.

/** A solid accent button (added to the shared Button's className: twMerge lets it replace the blue of the primary variant). */
export const ACCENT_BUTTON =
  "bg-gradient-to-br from-accent-500 via-accent-600 to-accent-700 text-white shadow-[0_0.5rem_1.25rem_-0.6rem_rgb(148_74_16/0.8)] ring-1 ring-white/15 focus-visible:outline-accent-600 enabled:hover:from-accent-600 enabled:hover:via-accent-700 enabled:hover:to-accent-800";

/** A panel (card) in the accent colour: a soft wash, a clear border. */
export const ACCENT_PANEL =
  "border-2 border-accent-500/50 bg-gradient-to-br from-accent-50 via-white to-accent-100/70 shadow-[0_0.5rem_1.5rem_-0.85rem_rgb(148_74_16/0.5)] dark:border-accent-400/45 dark:from-accent-500/15 dark:via-transparent dark:to-accent-500/10";

/** The strip of text across the top of an accent panel. */
export const ACCENT_PANEL_HEAD = "bg-accent-500/15 text-accent-800 dark:text-accent-200";

/** Coloured text on an accent panel (the designation next to a name). */
export const ACCENT_TEXT = "text-accent-700 dark:text-accent-300";

/** The round badge that carries an icon on an accent panel. */
export const ACCENT_BADGE = "bg-accent-600 text-white";
