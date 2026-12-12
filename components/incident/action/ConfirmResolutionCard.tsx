"use client";

// components/incident/action/ConfirmResolutionCard.tsx
// WHEN AN INCIDENT HAS BEEN RESOLVED, ITS REQUESTOR IS ASKED RIGHT ON THE PAGE (not in a dialog) whether it is solved: accept and close it with stars, or say it is not and re-open it. The form is the resolution form (dialogs/ResolutionForm).
import * as React from "react";
import { BadgeCheck } from "lucide-react";
import { DIALOG_CONTEXTS } from "@/lib/constants";
import { resolutionTitle, type ResolutionInput } from "@/lib/incident-update";
import { ResolutionForm } from "../dialogs/ResolutionForm";

export function ConfirmResolutionCard({ onConfirm }: { onConfirm: (p: ResolutionInput) => unknown }) {
  return (
    <section aria-label="Confirm the resolution" className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 font-heading text-lg font-bold text-ink">
        <span className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"><BadgeCheck className="size-5" aria-hidden /></span>
        {resolutionTitle(DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION)}
      </h2>
      <p className="mb-4 text-sm text-ink-soft">The support team has marked this incident as resolved. Tell them whether it is solved.</p>
      <ResolutionForm context={DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION} onConfirm={onConfirm} />
    </section>
  );
}
