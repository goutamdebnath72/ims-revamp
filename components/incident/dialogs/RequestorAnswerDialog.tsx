"use client";

// components/incident/dialogs/RequestorAnswerDialog.tsx
// THE THREE ANSWERS OF THE PERSON WHO RAISED AN INCIDENT, one dialog with three faces: "My problem is solved" (words and stars), "It is not solved yet" (what is wrong) and "Close this incident" (a reason and words). The words and the checks are lib/requestor-answer.ts. Closing is explained in plain words, because people press Close when they mean Resolved; when the support team has already acted, the dialog says so first. The form is only mounted while open, so it starts empty each time.
import * as React from "react";
import { Info } from "lucide-react";
import { SettingsContext } from "@/context/SettingsContext";
import { Alert, Button, DialogContent, DialogDescription, DialogHeader, DialogRoot, DialogTitle, Rating, Select, Textarea } from "@/components/ui";
import { USER_CLOSING_REASONS } from "@/lib/closing-rules";
import { ANSWER_WORDS, CLOSE_AFTER_SUPPORT, answerInput, answerProblem, type AnswerMode } from "@/lib/requestor-answer";
import type { ResolutionInput } from "@/lib/incident-update";

function Form({ mode, supportActed, onCancel, onConfirm }: { mode: AnswerMode; supportActed: boolean; onCancel: () => void; onConfirm: (p: ResolutionInput) => unknown }) {
  const { isSpellcheckEnabled } = React.useContext(SettingsContext);
  const words = ANSWER_WORDS[mode];
  const [comment, setComment] = React.useState("");
  const [rating, setRating] = React.useState(3);
  const [closingReason, setClosingReason] = React.useState("");
  const problem = answerProblem(mode, { comment, rating, closingReason });
  return (
    <div className="space-y-4">
      {mode === "close" && supportActed && <Alert tone="warning">{CLOSE_AFTER_SUPPORT}</Alert>}
      {words.difference && (
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/30 bg-sky-500/[0.08] p-3 text-sm leading-relaxed text-ink">
          <Info className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-300" aria-hidden />
          <p>{words.difference}</p>
        </div>
      )}
      {mode === "close" && <Select label="Reason for closing" required value={closingReason} onValueChange={setClosingReason} placeholder="Choose a reason" options={USER_CLOSING_REASONS.map((r) => ({ value: r, label: r }))} />}
      <Textarea label={words.commentLabel} required rows={4} value={comment} onChange={(e) => setComment(e.target.value)} spellCheck={isSpellcheckEnabled} placeholder={words.placeholder} autoFocus />
      {mode === "resolved" && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-sm font-semibold text-ink">How satisfied are you?</span>
          <Rating value={rating} onChange={setRating} label="Satisfaction rating" />
        </div>
      )}
      <div className="flex flex-wrap items-stretch justify-end gap-2.5 pt-1">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button once variant={mode === "resolved" ? "success" : mode === "close" ? "primary" : "danger"} disabled={problem !== null} onClick={() => onConfirm(answerInput(mode, { comment, rating, closingReason }))}>{words.confirm}</Button>
      </div>
    </div>
  );
}

export function RequestorAnswerDialog({ mode, supportActed, onClose, onConfirm }: { /** null: closed */ mode: AnswerMode | null; supportActed: boolean; onClose: () => void; onConfirm: (payload: ResolutionInput) => unknown }) {
  return (
    <DialogRoot open={mode !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        {mode && (
          <>
            <DialogHeader>
              <DialogTitle>{ANSWER_WORDS[mode].title}</DialogTitle>
              <DialogDescription>{ANSWER_WORDS[mode].intro}</DialogDescription>
            </DialogHeader>
            <Form mode={mode} supportActed={supportActed} onCancel={onClose} onConfirm={(p) => { const work = onConfirm(p); onClose(); return work; }} />
          </>
        )}
      </DialogContent>
    </DialogRoot>
  );
}
