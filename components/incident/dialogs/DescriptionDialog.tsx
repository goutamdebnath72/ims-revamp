"use client";

// components/incident/dialogs/DescriptionDialog.tsx
// The whole description of an incident, in a dialog (the details panel shows only the first lines of a long one). Line breaks are kept; the text can be scrolled when it is long.
import * as React from "react";
import { DialogRoot, DialogContent, DialogHeader, DialogTitle } from "@/components/ui";

export function DescriptionDialog({ open, onClose, description }: { open: boolean; onClose: () => void; description?: string | null }) {
  if (!description) return null;
  return (
    <DialogRoot open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="w-[min(46rem,calc(100vw-2rem))]" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>Full incident description</DialogTitle></DialogHeader>
        <p className="thin-scroll max-h-[60dvh] overflow-y-auto whitespace-pre-wrap break-words text-base leading-relaxed text-ink-soft">{description}</p>
      </DialogContent>
    </DialogRoot>
  );
}
