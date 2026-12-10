// components/ui/PageHeader.tsx
// The title of a page of the app: the same heading and the line under it as the Dashboard, and room on the right for the page's main action, and a slot on the left for the back button.
import * as React from "react";
import { cn } from "dsp-shared/cn";

export function PageHeader({ title, subtitle, action, back, className }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; /** the back button (BackButton), always drawn left of the title */ back?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("flex flex-wrap items-center justify-between gap-4", className)}>
      <div className="flex min-w-0 items-center gap-3.5">
        {back}
        <div className="min-w-0">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
        </div>
      </div>
      {action}
    </header>
  );
}
