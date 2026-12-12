"use client";

// components/incident/dialogs/ReferralDialog.tsx
// REFER AN INCIDENT TO A TEAM: tick the tasks wanted, say what is needed, submit. One dialog for every team; the team, its words and its tasks are given (lib/referral-tasks.ts). Starts empty each time it opens.
import * as React from "react";
import { Button, DialogRoot, DialogContent, DialogDescription, DialogHeader, DialogTitle, Textarea, ToggleChips } from "@/components/ui";
import { referralReady, type ReferralSubmitPayload, type ReferralTeam } from "@/lib/referral-tasks";

function ReferralForm({ team, onClose, onSubmit }: { team: ReferralTeam; onClose: () => void; onSubmit: (p: ReferralSubmitPayload) => unknown }) {
  const [tasks, setTasks] = React.useState<string[]>([]);
  const [comment, setComment] = React.useState("");
  const toggle = (t: string) => setTasks((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));
  return (
    <div className="space-y-4">
      <div>
        <p id="referral-tasks" className="mb-2 text-sm font-semibold text-ink">Required tasks <span className="font-normal text-ink-soft">(tick all that apply)</span></p>
        <ToggleChips label="Required tasks" values={tasks} onToggle={toggle} options={team.tasks.map((t) => ({ value: t, label: t }))} />
      </div>
      <Textarea label="Additional instructions / comment" required rows={4} value={comment} onChange={(e) => setComment(e.target.value)} autoFocus />
      <div className="flex flex-wrap justify-end gap-2.5 pt-1">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button once disabled={!referralReady(tasks, comment)} onClick={() => { const work = onSubmit({ tasks, comment, assignedTeam: team.team }); onClose(); return work; }}>Submit referral</Button>
      </div>
    </div>
  );
}

export function ReferralDialog({ team, open, onClose, onSubmit }: { team: ReferralTeam; open: boolean; onClose: () => void; onSubmit: (p: ReferralSubmitPayload) => unknown }) {
  return (
    <DialogRoot open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{team.title}</DialogTitle>
          <DialogDescription>{team.intro}</DialogDescription>
        </DialogHeader>
        <ReferralForm team={team} onClose={onClose} onSubmit={onSubmit} />
      </DialogContent>
    </DialogRoot>
  );
}
