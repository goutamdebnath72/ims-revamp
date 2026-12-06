// components/ui/surface.ts
//
// The DARK look of a card or a button-card, taken from ESS's home page (the gold standard of the dark theme, 2026-12-06): the glass colour of the theme (not a coloured gradient), the thin theme-coloured edge, the theme's own shadow and blur.
// Add DARK_CARD to a card's classes; the light look of the card stays whatever the card gives itself. To make every card of the app darker or lighter, change the tokens in app/globals.css (--ess-card, --ess-line, --ess-shadow), not these classes.
// DARK_GLOW goes on the soft coloured blob in a card's corner: the same strength as ESS's. DARK_BEAM goes on the thin bright line along a card's top edge: ESS has none, so it is hidden in dark.

/** Surface of a card in the dark theme: no gradient, the translucent card colour, the theme edge, the theme shadow, the glass blur. */
export const DARK_CARD = "dark:bg-none dark:bg-card dark:border-line dark:shadow-glass dark:backdrop-blur-[1.75rem] dark:backdrop-saturate-[1.6]";
/** The edge of a card that can be pressed, when the pointer is over it in the dark theme (ESS: the primary colour at half strength). */
export const DARK_CARD_HOVER = "dark:hover:border-primary-500/50";
/** The coloured blob in a card's corner, dark theme: ESS's strength (a quarter), and it does not brighten on hover. */
export const DARK_GLOW = "dark:opacity-25 dark:group-hover:opacity-25";
/** The bright line along a card's top edge: not in the dark theme. */
export const DARK_BEAM = "dark:hidden";
