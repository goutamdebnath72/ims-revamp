"use client";

import { Moon, Sun } from "lucide-react";
import { THEME_COOKIE, THEME_COOKIE_SECONDS } from "@/lib/theme";
import { cn } from "@/lib/cn";

/** Light/dark switch aligned with ESS: swaps html[data-theme], animates with .theme-fade, and persists the shared cookie. */
export default function ThemeToggle({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "vivid";
}) {
  function flip() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.classList.add("theme-fade");
    root.dataset.theme = next;
    window.setTimeout(() => root.classList.remove("theme-fade"), 450);
    document.cookie = `${THEME_COOKIE}=${next}; Path=/; Max-Age=${THEME_COOKIE_SECONDS}; SameSite=Lax${
      window.location.protocol === "https:" ? "; Secure" : ""
    }`;
  }

  if (variant === "vivid") {
    return (
      <button
        type="button"
        onClick={flip}
        aria-label="Switch between light and dark theme"
        title="Switch between light and dark theme"
        className={cn(
          "press group relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border px-4 text-[0.8125rem] font-bold tracking-[0.01em] transition-all duration-200 hover:-translate-y-0.5",
          "border-indigo-500/50 bg-gradient-to-r from-indigo-600 via-primary-600 to-sky-500 text-white shadow-[0_1px_0_rgb(255_255_255/0.35)_inset,0_0.45rem_1.25rem_-0.25rem_rgb(37_99_235/0.55)] hover:shadow-[0_1px_0_rgb(255_255_255/0.4)_inset,0_0.6rem_1.5rem_-0.25rem_rgb(37_99_235/0.7)]",
          "dark:border-amber-400/70 dark:bg-gradient-to-r dark:from-amber-400/30 dark:via-orange-400/20 dark:to-amber-500/25 dark:text-amber-100 dark:shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_0_1.35rem_-0.2rem_rgb(251_191_36/0.55)] dark:hover:border-amber-300 dark:hover:text-white dark:hover:shadow-[0_1px_0_rgb(255_255_255/0.25)_inset,0_0_1.75rem_-0.15rem_rgb(251_191_36/0.75)]",
          className
        )}
      >
        <Sun className="hidden size-4 text-amber-300 drop-shadow-[0_0_0.375rem_rgb(251_191_36/0.85)] dark:block" />
        <Moon className="size-4 text-sky-100 drop-shadow-[0_0_0.375rem_rgb(255_255_255/0.5)] dark:hidden" />
        <span className="hidden whitespace-nowrap sm:inline">
          <span className="dark:hidden">Dark Mode</span>
          <span className="hidden dark:inline">Light Mode</span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={flip}
      aria-label="Switch between light and dark theme"
      title="Switch theme"
      className={cn(
        "press grid size-11 shrink-0 cursor-pointer place-items-center rounded-2xl border border-line bg-card-solid/70 text-ink transition hover:-translate-y-0.5 hover:border-primary-500/50 hover:text-primary-600 dark:hover:text-primary-300",
        className
      )}
    >
      <Sun className="hidden size-5 dark:block" />
      <Moon className="size-5 dark:hidden" />
    </button>
  );
}
