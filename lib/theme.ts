// lib/theme.ts
// Light/dark theme helpers aligned with ESS (zero runtime dependencies, pure JS/TS).

export type Theme = "light" | "dark";

/** Shared browser cookie holding the last chosen theme across page loads. */
export const THEME_COOKIE = "ess.theme";
export const THEME_COOKIE_SECONDS = 365 * 24 * 60 * 60;

export function parseTheme(value: unknown): Theme | null {
  return value === "light" || value === "dark" ? value : null;
}

export function resolveTheme(input: {
  saved?: unknown;
  cookie?: unknown;
}): Theme | null {
  return parseTheme(input.saved) ?? parseTheme(input.cookie);
}

/** Sets data-theme from prefers-color-scheme before first paint when no cookie is present. */
export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement;if(!d.getAttribute("data-theme")){d.setAttribute("data-theme",window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");}})();`;
