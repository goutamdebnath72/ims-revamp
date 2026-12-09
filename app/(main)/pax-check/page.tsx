// app/(main)/pax-check/page.tsx
//
// THE PAX DIRECTORY CHECK, for the C&IT admin and the system admin. Every incident leaves a sighting of the PAX it was raised with; where those disagree with the master directory they are listed here (lib/pax-anomalies.ts).
// The master directory is corrected in the intranet's PAX editor, by the HOD of C&IT or the person the HOD delegated: its audit and clash rules live there, so this page only reports. Its buttons open the intranet in a new tab and ASK it to open the editor
// (dsp-shared/paxFix): signed in there, the editor opens by itself, filled in where it can be; not signed in, the sign-in window comes up first.
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { CheckCircle2, RefreshCw, TriangleAlert } from "lucide-react";
import { MANAGE_PAX_QUESTION, intranetAskLink } from "dsp-shared/paxFix";
import { BackButton, Button, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { IntranetLink } from "@/components/pax/IntranetLink";
import { PaxAnomalyList } from "@/components/pax/PaxAnomalyList";
import { usePaxCheck } from "@/components/pax/usePaxCheck";
import useBack from "@/hooks/useBack";
import { USER_ROLES } from "@/lib/constants";

export default function PaxCheckPage() {
  const { data: session, status } = useSession();
  const goBack = useBack("/");
  const { state, reload } = usePaxCheck();
  if (status === "loading") return null;
  const role = session?.user?.role;
  if (role !== USER_ROLES.ADMIN && role !== USER_ROLES.SYS_ADMIN) {
    return <EmptyState tone="amber" icon={<TriangleAlert />} title="This page is for the administrators" level={2} actions={<Button variant="outline" onClick={goBack}>Go back</Button>}>Only the C&amp;IT admin and the system admin can check the PAX directory.</EmptyState>;
  }
  const ticketNo = session?.user?.ticketNo ?? null; // the intranet's sign-in window then asks for the password only
  const intranet = state.phase === "ready" ? state.intranetUrl : null;
  return (
    <div className="space-y-6">
      <PageHeader
        back={<BackButton onClick={goBack} />}
        title="PAX directory check"
        subtitle="Where the PAX numbers people typed when raising incidents do not agree with the PAX directory"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {intranet && <IntranetLink href={intranetAskLink(intranet, MANAGE_PAX_QUESTION, ticketNo)}>Open the PAX editor</IntranetLink>}
            <Button variant="outline" onClick={reload} disabled={state.phase === "loading"}><RefreshCw className="size-4" aria-hidden />Refresh</Button>
          </div>
        }
      />
      {state.phase === "loading" && (
        <div role="status" aria-label="Checking the PAX numbers" className="grid grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 w-full rounded-2xl" />)}
        </div>
      )}
      {state.phase === "error" && <EmptyState tone="amber" icon={<TriangleAlert />} title="The check could not be made" level={2} actions={<Button variant="outline" onClick={reload}>Try again</Button>}>Something went wrong while reading the numbers. Please try again.</EmptyState>}
      {state.phase === "unreadable" && <EmptyState tone="amber" icon={<TriangleAlert />} title="The PAX directory cannot be read yet" level={2}>The database owner has to run sql/postgres/09_pax_directory_read.sql once. Until then nothing can be compared.</EmptyState>}
      {state.phase === "ready" && state.anomalies.length === 0 && <EmptyState icon={<CheckCircle2 />} title="Everything agrees with the directory" level={2}>Every PAX number used so far in the Raise form is in the PAX directory for its place.</EmptyState>}
      {state.phase === "ready" && state.anomalies.length > 0 && (
        <>
          <p className="max-w-[48rem] text-sm leading-relaxed text-ink-soft">
            {state.anomalies.length} {state.anomalies.length === 1 ? "number differs" : "numbers differ"}. To correct the directory, press the button on a card: the PAX editor opens in the intranet, in a new tab, with the number and the place filled in where it can. Only the HOD of C&amp;IT, or the person the HOD has authorised, can add, change or delete a line there; you sign in to the intranet if you are not signed in already.
          </p>
          <PaxAnomalyList anomalies={state.anomalies} intranet={intranet} ticketNo={ticketNo} />
        </>
      )}
    </div>
  );
}
