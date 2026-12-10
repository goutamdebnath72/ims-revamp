// components/ui/EmptyState.tsx
// The page of a list that has nothing to show yet or nothing that matches: a large soft icon, a title, a line of help and, below, the actions that get the person out of it.
import * as React from "react";
import { cn } from "dsp-shared/cn";

export function EmptyState({ icon, title, children, actions, tone = "primary", level = 3, className }: { icon: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode; tone?: "primary" | "amber"; /** the heading level: 2 when the state is the first thing under the page title, 3 when it sits under a results heading */ level?: 2 | 3; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-4 py-12 text-center", className)}>
      <span className={cn("grid size-20 place-items-center rounded-[1.75rem] ring-1 [&>svg]:size-9",
        tone === "amber" ? "bg-amber-500/12 text-amber-700 ring-amber-500/30 dark:text-amber-300" : "bg-gradient-to-br from-primary-500/20 to-violet-500/15 text-primary-700 ring-primary-500/30 dark:text-primary-300")}>
        {icon}
      </span>
      {React.createElement(`h${level}`, { className: "mt-5 font-heading text-xl font-bold tracking-tight text-ink" }, title)}
      {children && <p className="mt-1.5 max-w-[34rem] text-sm leading-relaxed text-ink-soft">{children}</p>}
      {actions && <div className="mt-6 flex flex-wrap items-stretch justify-center gap-3">{actions}</div>}
    </div>
  );
}
