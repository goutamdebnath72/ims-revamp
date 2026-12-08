"use client";

// components/incident/dialogs/ResolutionDialog.tsx
// The resolution form in a dialog. The form (ResolutionForm) starts afresh each time the dialog opens, because it is only mounted while open.
import * as React from "react";
import { DialogRoot, DialogContent, DialogHeader, DialogTitle } from "@/components/ui";
import { resolutionTitle, type ResolutionInput } from "@/lib/incident-update";
import { ResolutionForm } from "./ResolutionForm";

export function ResolutionDialog({ open, onClose, onConfirm, context }: { open: boolean; onClose: () => void; onConfirm: (payload: ResolutionInput) => void; context: string }) {
  return (
    <DialogRoot open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{resolutionTitle(context)}</DialogTitle></DialogHeader>
        <ResolutionForm context={context} autoFocus onCancel={onClose} onConfirm={(p) => { onConfirm(p); onClose(); }} />
      </DialogContent>
    </DialogRoot>
  );
}
