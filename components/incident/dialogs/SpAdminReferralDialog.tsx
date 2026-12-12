"use client";

// components/incident/dialogs/SpAdminReferralDialog.tsx
// HAND A GENERAL INCIDENT TO THE SP ADMIN: the admin writes why, and submits. The rules are lib/sp-admin-referral.ts (the reason needs a few words; the server checks it again). Starts empty each time it opens.
import * as React from "react";
import { Button, DialogRoot, DialogContent, DialogDescription, DialogHeader, DialogTitle, Textarea } from "@/components/ui";
import { reasonProblem } from "@/lib/sp-admin-referral";

function Form({ onClose, onSubmit }: { onClose: () => void; onSubmit: (reason: string) => unknown }) {
  const [reason, setReason] = React.useState("");
  return (
    <div className="space-y-4">
      <Textarea label="Why are you referring this to the SP Admin?" required rows={4} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
      <div className="flex flex-wrap justify-end gap-2.5 pt-1">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button once disabled={reasonProblem(reason) !== null} onClick={() => { const work = onSubmit(reason.trim()); onClose(); return work; }}>Refer to SP Admin</Button>
      </div>
    </div>
  );
}

export function SpAdminReferralDialog({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (reason: string) => unknown }) {
  return (
    <DialogRoot open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Refer incident to the SP Admin</DialogTitle>
          <DialogDescription>The SP Admin will look after this incident from here. You can still read it, but you cannot change it after this.</DialogDescription>
        </DialogHeader>
        <Form onClose={onClose} onSubmit={onSubmit} />
      </DialogContent>
    </DialogRoot>
  );
}
