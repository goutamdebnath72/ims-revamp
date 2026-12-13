// components/ui/KeyCap.tsx
//
// Keyboard keys drawn as keys, for instructions like "press Windows + R".
// Many DSP users do not know which key is "the Windows key", so it is shown as what is printed on it: the four-square picture, with no word.
// Every key is centred on the line (align-middle), so the picture key and the text keys always sit at the SAME level.
// Use <WindowsKey /> for that key and <KeyCap>Pause / Break</KeyCap> for any other key (its name as text). Both come in two sizes so every instruction in the app looks the same.

import * as React from "react";
import { cn } from "dsp-shared/cn";

type KeySize = "sm" | "md";

const BASE =
  "inline-flex shrink-0 items-center justify-center align-middle border border-b-[0.1875rem] shadow-sm select-none";

const SIZES: Record<KeySize, string> = {
  sm: "h-6 min-w-[1.75rem] rounded-md px-1.5 text-[0.6875rem]",
  md: "h-10 min-w-[2.5rem] rounded-lg px-2.5 text-base",
};

const TONE =
  "border-amber-600/60 bg-gradient-to-b from-white to-amber-50 text-slate-900 dark:border-amber-400/70 dark:from-slate-700 dark:to-slate-900 dark:text-amber-100";

/** Any key, shown by its name. */
export function KeyCap({
  children,
  size = "md",
  className,
}: {
  children: React.ReactNode;
  size?: KeySize;
  className?: string;
}) {
  return <kbd className={cn(BASE, SIZES[size], TONE, "font-mono font-extrabold", className)}>{children}</kbd>;
}

/** The Windows key: the four-square picture only. Screen readers still hear "Windows key". */
export function WindowsKey({ size = "md", className }: { size?: KeySize; className?: string }) {
  return (
    <kbd
      aria-label="Windows key"
      className={cn(BASE, SIZES[size], TONE, "text-amber-700 dark:text-amber-300", className)}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={size === "sm" ? "size-3.5" : "size-5"}>
        <rect x="2" y="2" width="9" height="9" rx="1" />
        <rect x="13" y="2" width="9" height="9" rx="1" />
        <rect x="2" y="13" width="9" height="9" rx="1" />
        <rect x="13" y="13" width="9" height="9" rx="1" />
      </svg>
    </kbd>
  );
}
