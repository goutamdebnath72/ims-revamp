// components/ui/Skeleton.tsx
// A grey bar with a light sweep across it (.shimmer in globals.css; still under reduced motion), shown where text is still on its way.
import * as React from "react";
import { cn } from "dsp-shared/cn";

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("shimmer block rounded-lg", className)} />;
}
