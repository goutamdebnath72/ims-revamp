"use client";

// components/pax/PaxCardDeleteDialog.tsx
//
// THE QUESTION BEFORE A CARD IS DELETED (my request, 2026-12-24): one window for the whole page, opened by the little bin on a card (components/pax/PaxAnomalyList.tsx), loaded only when first opened (components/pax/lazyPaxCardDeleteDialog.ts).
// Deleting a card only hides it, for every admin (DELETE /api/admin/pax-check, lib/pax-dismiss.ts): the window says so in plain words, so nobody fears that the directory or the Raise form changes.
import * as React from "react";
import { Trash2 } from "lucide-react";
import { citName } from "dsp-shared/citName";
import { Button, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from "@/components/ui";
import { announcePaxChanged } from "@/components/pax/paxLive";
import type { PaxAnomaly } from "@/lib/pax-anomalies";

export interface PaxCardDeleteDialogProps {
  /** the card to delete, or null when the window is closed */
  open: PaxAnomaly | null;
  onOpenChange: (open: boolean) => void;
}

/** Asks the server to delete the card; resolves to the sentence to show when it did not work, or null when it did. */
async function deleteCard(a: PaxAnomaly): Promise<string | null> {
  try {
    const res = await fetch("/api/admin/pax-check", {
      method: "DELETE",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ departmentCode: a.departmentCode, location: a.location, paxNo: a.paxNo }),
    });
    if (res.ok || res.status === 404) return null; // 404: somebody else has just deleted it (or the number was saved in the directory): the card is gone either way
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    return data?.error ?? "The card could not be deleted. Please try again.";
  } catch {
    return "The card could not be deleted. Please check the connection and try again.";
  }
}

export function PaxCardDeleteDialog({ open: card, onOpenChange }: PaxCardDeleteDialogProps) {
  const [problem, setProblem] = React.useState<string | null>(null);
  React.useEffect(() => { setProblem(null); }, [card]);
  const remove = async () => {
    if (!card) return;
    const failed = await deleteCard(card);
    if (failed) { setProblem(failed); return; }
    onOpenChange(false);
    announcePaxChanged(); // the page looks again at once: the card fades and folds, and the sidebar's number follows
  };
  return (
    <DialogRoot open={card !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <Trash2 className="size-6 text-red-600 dark:text-red-400" aria-hidden />
            Delete this card?
          </DialogTitle>
          <DialogDescription>
            {card ? `${card.paxNo} · ${card.location} · ${citName(card.departmentName) || "Department not found"}` : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-ink">
          <p>The card is removed for every admin, and it does not come back.</p>
          <p className="text-ink-soft">Nothing else changes. The PAX directory is not touched, and the Raise form and the intranet keep using the same numbers as before.</p>
          {problem && <p role="alert" className="font-semibold text-red-700 dark:text-red-300">{problem}</p>}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button variant="danger" once onClick={remove}>Delete card</Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
