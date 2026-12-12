"use client";

// components/incident/action/AdminTroubleshootForm.tsx
// THE ADMIN'S TROUBLESHOOTING BY PHONE (the rules and the words: lib/troubleshooting.ts). Shown to the admin and the super-admin on an incident that Telecom, ETL or a vendor could be sent to.
//   - When the person who raised it ran the guided self-check to its end, or the admin has already recorded his own, a green line says so and the referral buttons are on.
//   - Otherwise (the person skipped the self-check, left it unfinished, or the type has none) the admin phones the person (or somebody on site), does the checks together and records them here: who was on the line, each check answered Yes / No / N/A, and what was found. Until then the referral buttons stay off.
// What was found is also judged by the AI review (components/incident/action/useRemarkCheck.ts): a vague finding keeps the button off and says what to add.
import * as React from "react";
import { CircleCheck, PhoneCall } from "lucide-react";
import { Button, Input, Textarea } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { ANSWERS, adminRecordOf, adminRecordProblem, checklistOf, foundProblem, requiresTroubleshooting, troubleshootingState, type Answer, type AdminRecord } from "@/lib/troubleshooting";
import type { IncidentDTO } from "@/lib/types";
import { useRemarkCheck } from "./useRemarkCheck";

const CHIP = "press cursor-pointer rounded-full border px-3 py-0.5 text-xs font-bold transition";

export function AdminTroubleshootForm({ incident, busy, disabled, onSubmit }: { incident: IncidentDTO; busy: boolean; disabled: boolean; onSubmit: (record: AdminRecord) => unknown }) {
  const type = incident.incidentType?.name;
  const list = checklistOf(type);
  const state = troubleshootingState(incident);
  const [contactName, setName] = React.useState(incident.requestor?.name ?? "");
  const [contactPhone, setPhone] = React.useState(incident.contactNo ?? "");
  const [answers, setAnswers] = React.useState<Record<string, Answer>>({});
  const [found, setFound] = React.useState("");

  const record: AdminRecord = { contactName, contactPhone, checks: (list ?? []).filter((q) => answers[q]).map((question) => ({ question, answer: answers[question] })), found };
  const problem = adminRecordProblem(record, type);
  const review = useRemarkCheck("admin_found", found, foundProblem(found) === null, type);
  const touched = Boolean(found.trim() || Object.keys(answers).length);

  if (!requiresTroubleshooting(type) || !list) return null;

  if (state.ok) {
    const mine = adminRecordOf(incident);
    return (
      <div role="status" className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3">
        <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden />
        <div className="text-sm">
          <p className="font-bold text-ink">Troubleshooting is on record: you may refer the job.</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
            {state.by === "user" ? "The person who raised it ran the self-check to its conclusion (see \"How it was raised\")." : `Recorded by phone with ${mine?.record.contactName ?? "the caller"} (see the audit trail).`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/[0.07] p-4">
      <div className="flex items-start gap-2.5">
        <PhoneCall className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden />
        <div>
          <p className="text-sm font-bold text-ink">Troubleshoot by phone first</p>
          <p className="text-xs leading-relaxed text-ink-soft">{state.need}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Who is on the phone?" required value={contactName} onChange={(e) => setName(e.target.value)} disabled={disabled} placeholder="Name" />
        <Input label="Their phone number" required inputMode="numeric" maxLength={10} value={contactPhone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} disabled={disabled} placeholder="PAX (5 digits) or mobile (10 digits)" />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-semibold text-ink">Checks done together with them <span className="text-red-500">*</span></p>
        <ul className="space-y-1.5">
          {list.map((q) => (
            <li key={q} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-line bg-white/70 px-3 py-1.5 dark:bg-white/[0.04]">
              <span className="min-w-0 flex-1 basis-[14rem] text-[0.8125rem] text-ink">{q}</span>
              <span role="group" aria-label={q} className="flex gap-1.5">
                {ANSWERS.map((a) => (
                  <button key={a} type="button" aria-pressed={answers[q] === a} disabled={disabled} onClick={() => setAnswers((cur) => ({ ...cur, [q]: a }))}
                    className={cn(CHIP, answers[q] === a ? (a === "Yes" ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200" : a === "No" ? "border-rose-500/60 bg-rose-500/15 text-rose-800 dark:text-rose-200" : "border-slate-500/50 bg-slate-500/15 text-ink") : "border-line text-ink-soft hover:border-primary-500/45 hover:text-ink")}>{a}</button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Textarea label="What did you find?" required rows={3} value={found} onChange={(e) => setFound(e.target.value)} disabled={disabled} placeholder="e.g. The link light stays off even with a second cable, so the wall socket looks dead"
        helperText={review.state === "vague" ? review.message : review.state === "checking" ? "Checking that it is clear…" : undefined} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 basis-[12rem] text-xs text-ink-soft" aria-live="polite">{touched && problem ? problem : ""}</p>
        <Button once loading={busy} disabled={disabled || Boolean(problem) || review.holds} onClick={() => onSubmit(record)}>Save troubleshooting record</Button>
      </div>
    </div>
  );
}
