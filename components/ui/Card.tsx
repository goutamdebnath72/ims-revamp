import * as React from "react";
import { cn } from "dsp-shared/cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "glass" | "solid" | "tile";
}

export function Card({
  variant = "glass",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-3xl p-6",
        variant === "glass" && "glass",
        variant === "solid" &&
          "border border-line bg-card-solid shadow-[0_0.75rem_2rem_-1rem_rgb(3_105_161/0.2)] dark:shadow-none",
        variant === "tile" && "tile rounded-2xl p-4",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Section({
  title,
  hint,
  icon,
  action,
  children,
  className,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("glass min-w-0 rounded-[2rem] p-6 sm:p-8", className)}
    >
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {icon && (
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-500/10 text-primary-800 dark:text-primary-300">
              {icon}
            </span>
          )}
          <div>
            <h2 className="font-heading text-2xl font-bold text-ink">
              {title}
            </h2>
            {hint && <p className="text-sm text-ink-soft">{hint}</p>}
          </div>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
