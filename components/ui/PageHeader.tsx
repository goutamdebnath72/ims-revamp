// components/ui/PageHeader.tsx
// The title of a page of the app: the same heading and the line under it as the Dashboard, and room on the right for the page's main action.
import * as React from "react";
import { cn } from "@/lib/cn";

export function PageHeader({ title, subtitle, action, className }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("flex flex-wrap items-center justify-between gap-4", className)}>
      <div className="min-w-0">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
