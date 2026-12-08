"use client";

// components/incident/dialogs/ResolutionForm.tsx
// THE FORM OF A FINAL STEP: an admin or team resolves or closes (the two are a switch), a requestor closes with a reason, a requestor answers a resolution (accept and close with stars, or say it is not solved and re-open). It is shown in a dialog (ResolutionDialog) or inline in the page (the requestor's answer). The words and rules are lib/incident-update.ts. A new copy of the form starts empty each time it is shown.
import * as React from "react";
import { SettingsContext } from "@/context/SettingsContext";
import { Button, Rating, SegmentedControl, Select, Textarea } from "@/components/ui";
import { DIALOG_CONTEXTS, RESOLUTION_ACTIONS } from "@/lib/constants";
import { asksForRating, closingReasonsFor, initialResolutionAction, resolutionConfirmDisabled, type ResolutionInput } from "@/lib/incident-update";

export function ResolutionForm({ context, onConfirm, onCancel, autoFocus }: { context: string; onConfirm: (payload: ResolutionInput) => void; onCancel?: () => void; autoFocus?: boolean }) {
  const { isSpellcheckEnabled } = React.useContext(SettingsContext);
  const [comment, setComment] = React.useState("");
  const [rating, setRating] = React.useState(3);
  const [action, setAction] = React.useState<string>(initialResolutionAction(context));
  const [closingReason, setClosingReason] = React.useState("");
  const confirming = context === DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION;
  const disabled = resolutionConfirmDisabled({ action, context, comment, closingReason });

  return (
    <div className="space-y-4">
      {context === DIALOG_CONTEXTS.ADMIN_RESOLVE_CLOSE && (
        <SegmentedControl label="What to do" value={action} onChange={setAction} className="w-full [&>button]:flex-1" options={[{ value: RESOLUTION_ACTIONS.RESOLVE, label: "Resolve incident" }, { value: RESOLUTION_ACTIONS.CLOSE, label: "Close incident" }]} />
      )}
      {action === RESOLUTION_ACTIONS.CLOSE && (
        <Select label="Reason for closing" required value={closingReason} onValueChange={setClosingReason} placeholder="Choose a reason" options={closingReasonsFor(context).map((r) => ({ value: r, label: r }))} />
      )}
      <Textarea label={confirming ? "Provide feedback (comment)" : "Final comment"} required rows={4} value={comment} onChange={(e) => setComment(e.target.value)} spellCheck={isSpellcheckEnabled} autoFocus={autoFocus} />
      {asksForRating(action, context) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span id="rating-label" className="text-sm font-semibold text-ink">Satisfaction rating</span>
          <Rating value={rating} onChange={setRating} label="Satisfaction rating" />
        </div>
      )}
      <div className="flex flex-wrap items-stretch justify-end gap-2.5 pt-1">
        {onCancel && <Button variant="ghost" onClick={onCancel}>Cancel</Button>}
        {confirming ? (
          <>
            <Button variant="danger" className="flex-1 basis-[11rem]" disabled={!comment.trim()} onClick={() => onConfirm({ action: RESOLUTION_ACTIONS.RE_OPEN, comment })}>This is not solved (re-open)</Button>
            <Button variant="success" className="flex-1 basis-[11rem]" disabled={!comment.trim()} onClick={() => onConfirm({ action: RESOLUTION_ACTIONS.ACCEPT_CLOSE, comment, rating })}>Accept &amp; close incident</Button>
          </>
        ) : (
          <Button disabled={disabled} onClick={() => onConfirm({ action, comment, rating: action === RESOLUTION_ACTIONS.RESOLVE ? rating : null, closingReason: action === RESOLUTION_ACTIONS.CLOSE ? closingReason : null })}>
            {action === RESOLUTION_ACTIONS.RESOLVE ? "Confirm resolution" : "Confirm closure"}
          </Button>
        )}
      </div>
    </div>
  );
}
