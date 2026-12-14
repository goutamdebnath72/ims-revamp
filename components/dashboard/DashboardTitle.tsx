"use client";

// components/dashboard/DashboardTitle.tsx
// THE TITLE OF A ONE-SCREEN DASHBOARD PAGE (fitPage.css) and the line under it: both follow the window's height (the --fit-title and --fit-sub sizes there) up to their normal size.
import * as React from "react";

export function DashboardTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="min-w-0">
      <h2 className="font-heading font-bold tracking-tight text-ink text-[length:var(--fit-title)]">{title}</h2>
      <p className="mt-0.5 font-medium text-ink-soft text-[length:var(--fit-sub)]">{sub}</p>
    </div>
  );
}
