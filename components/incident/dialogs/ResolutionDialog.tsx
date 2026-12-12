"use client";

// components/incident/dialogs/ResolutionDialog.tsx
// The resolution form in a dialog. The form (ResolutionForm) starts afresh each time the dialog opens, because it is only mounted while open.
import * as React from "react";
import { DialogRoot, DialogContent, DialogHeader, DialogTitle } from "@/components/ui";
import { resolutionTitle, type ResolutionInput } from "@/lib/incident-update";
import type { AuditEntryDTO } from "@/lib/types";
import { ResolutionForm } from "./ResolutionForm";

export function ResolutionDialog({ open, onClose, onConfirm, context, trail }: { open: boolean; onClose: () => void; onConfirm: (payload: ResolutionInput) => unknown; context: string; trail?: readonly AuditEntryDTO[] }) {
  return (
    <DialogRoot open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{resolutionTitle(context)}</DialogTitle></DialogHeader>
        <ResolutionForm context={context} trail={trail} autoFocus onCancel={onClose} onConfirm={(p) => { const work = onConfirm(p); onClose(); return work; }} />
      </DialogContent>
    </DialogRoot>
  );
}
