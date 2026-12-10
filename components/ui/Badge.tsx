import * as React from "react";
import { cn } from "dsp-shared/cn";

export type BadgeTone =
  | "neutral"
  | "primary"
  | "info"
  | "warning"
  | "success"
  | "danger"
  | "secondary";

const toneClasses: Record<BadgeTone, string> = {
  neutral:
    "border-line bg-card-solid/70 text-ink-soft dark:bg-white/5 dark:text-ink-soft",
  primary:
    "border-primary-500/30 bg-primary-500/12 text-primary-800 dark:text-primary-300",
  info: "border-sky-500/30 bg-sky-500/12 text-sky-800 dark:text-sky-300",
  warning:
    "border-amber-500/35 bg-amber-500/15 text-amber-800 dark:text-amber-300",
  success:
    "border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  danger:
    "border-red-500/35 bg-red-500/15 text-red-700 dark:text-red-300",
  secondary:
    "border-violet-500/35 bg-violet-500/12 text-violet-800 dark:text-violet-300",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "chip inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide",
        toneClasses[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
