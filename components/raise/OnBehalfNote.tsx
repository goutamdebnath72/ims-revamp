// components/raise/OnBehalfNote.tsx
//
// THE ONE NOTE of an incident raised on somebody else's behalf (an admin's "Another User", or the colleague of an ESS password reset): everything below follows the affected person, and nothing of the person raising it is used.
// I show this only once the affected person is verified (lib/raise-subject.ts decides who that is). A caller who is not a DSP employee (lib/outside-caller.ts) gets its own wording from me: no ticket, no sign-in.
import * as React from "react";
import { UsersRound } from "lucide-react";
import type { RaiseSubject } from "@/lib/raise-subject";

export function OnBehalfNote({ subject }: { subject: RaiseSubject }) {
  if (!subject.known || !subject.other) return null;
  if (subject.caller) {
    return (
      <p role="note" className="flex items-start gap-2.5 rounded-2xl border border-primary-500/25 bg-primary-500/8 px-4 py-3 text-sm font-medium text-ink">
        <UsersRound className="mt-0.5 size-4 shrink-0 text-primary-600 dark:text-sky-300" aria-hidden />
        <span>
          Raised on the phone for <strong>{subject.name}</strong>, who is not a DSP employee. The contact number and location below are the caller&apos;s; none of your own details are used. The caller has no IMS sign-in, so you stay the one who answers for this call: tell them by phone, and answer here for them.
        </span>
      </p>
    );
  }
  return (
    <p role="note" className="flex items-start gap-2.5 rounded-2xl border border-primary-500/25 bg-primary-500/8 px-4 py-3 text-sm font-medium text-ink">
      <UsersRound className="mt-0.5 size-4 shrink-0 text-primary-600 dark:text-sky-300" aria-hidden />
      <span>
        Raised on behalf of <strong>{subject.name ?? `ticket ${subject.ticketNo}`}</strong> ({subject.ticketNo}). The department, contact number and location below are theirs; none of your own details are used. They will see this incident in their own sign-in, with your name as the one who raised it for them.
      </span>
    </p>
  );
}
