// components/incident/ContactNotice.tsx
//
// HOW TO REACH THE PERSON, said at the top of an incident to the people who work on it: the admin and sup-admin from the start, the Network / BAMS vendor, Telecom or ETL once the incident is referred to them. The words and colours: lib/contact-notice.ts. Nothing when the person was not asked (an executive's CUG, an older incident).
import * as React from "react";
import { PhoneCall } from "lucide-react";
import { contactNotice } from "@/lib/contact-notice";
import { affectedTicketOf } from "@/lib/on-behalf";
import { parseContactPax, parseDescription } from "@/lib/raise-journey";
import type { IncidentDTO } from "@/lib/types";

/** the number is bold and amber so it catches the eye (my rule, 2026-12-23) */
function NoticeText({ text, number }: { text: string; number: string }) {
  const at = number ? text.indexOf(number) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<strong className="font-bold text-amber-600 dark:text-amber-300">{number}</strong>{text.slice(at + number.length)}</>;
}

export function ContactNotice({ incident }: { incident: IncidentDTO }) {
  const notice = React.useMemo(
    () => contactNotice(parseContactPax(parseDescription(incident.description).contactPax), incident.contactNo, Boolean(affectedTicketOf(incident))),
    [incident],
  );
  if (!notice) return null;
  return (
    <section role="note" aria-label="How to reach the person" className="flex items-start gap-3.5 rounded-3xl border border-emerald-500/45 bg-emerald-500/10 p-4 sm:p-5">
      <span aria-hidden className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-emerald-600 text-white"><PhoneCall className="size-5" /></span>
      <div className="min-w-0">
        <p className="font-heading text-lg font-bold leading-tight text-ink">{notice.title}</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft"><NoticeText text={notice.text} number={notice.number} /></p>
      </div>
    </section>
  );
}
