// components/incident/OnBehalfBanner.tsx
//
// WHO RAISED THIS FOR WHOM, said loudly at the top of an incident that was raised on somebody's behalf (lib/on-behalf.ts decides what is true for the person looking). The affected person sees, in their own sign-in, in amber, WHO raised it for them;
// the person who raised it sees that it is on behalf of somebody; an admin or vendor sees both names. Nothing for an ordinary incident.
import * as React from "react";
import { UsersRound } from "lucide-react";
import { affectedLabel, type OnBehalfView } from "@/lib/on-behalf";
import { cn } from "dsp-shared/cn";
import { citName } from "dsp-shared/citName";

const who = (p: { name: string; ticketNo: string; department: string | null }) => (
  <>
    <strong className="font-bold text-ink">{p.name}</strong> ({p.ticketNo}){p.department ? <> of {citName(p.department)}</> : null}
  </>
);

export function OnBehalfBanner({ view }: { view: OnBehalfView | null }) {
  if (!view) return null;
  const mine = view.kind === "for-you";
  const outside = view.kind === "caller" || view.kind === "caller-by-you";
  return (
    <section
      role="note"
      aria-label={mine ? "Raised on your behalf" : "Raised on behalf of somebody"}
      className={cn(
        "flex items-start gap-3.5 rounded-3xl border p-4 sm:p-5",
        mine ? "border-amber-500/50 bg-amber-500/15 shadow-sm" : "border-primary-500/25 bg-primary-500/8"
      )}
    >
      <span aria-hidden className={cn("mt-0.5 grid size-10 shrink-0 place-items-center rounded-full text-white", mine ? "bg-amber-600" : "bg-primary-600")}>
        <UsersRound className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="font-heading text-lg font-bold leading-tight text-ink">
          {outside ? "Raised on the phone for a caller who is not a DSP employee" : mine ? "Raised on your behalf" : view.kind === "by-you" ? "You raised this on behalf of somebody" : "Raised on behalf of somebody else"}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">
          {view.kind === "for-you" && (
            <>{who(view.by)} raised this incident for you. Follow it here, add a comment, and confirm when it is solved.</>
          )}
          {view.kind === "by-you" && (
            <>It is about <strong className="font-bold text-ink">{affectedLabel(view.forWhom)}</strong> ({view.forWhom.ticketNo}), who can see it in their own sign-in. The department, contact number and location are theirs.</>
          )}
          {view.kind === "caller-by-you" && (
            <>The caller is <strong className="font-bold text-ink">{view.caller}</strong>. They have no IMS sign-in, so you stay the one who answers for this call: tell them by phone, and answer here for them.</>
          )}
          {view.kind === "caller" && (
            <>The caller is <strong className="font-bold text-ink">{view.caller}</strong>. {who(view.by)} took the call and raised it for them. The caller has no IMS sign-in; the contact number and location are the caller&apos;s.</>
          )}
          {view.kind === "other" && (
            <>{who(view.by)} raised it for <strong className="font-bold text-ink">{affectedLabel(view.forWhom)}</strong> ({view.forWhom.ticketNo}), the affected person. The contact number and location are theirs.</>
          )}
        </p>
      </div>
    </section>
  );
}
