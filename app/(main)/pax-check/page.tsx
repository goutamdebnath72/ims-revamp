// app/(main)/pax-check/page.tsx
//
// THE PAX DIRECTORY CHECK, for the C&IT admin and the system admin. Every incident leaves a sighting of the PAX it was raised with; where those disagree with the master directory they are listed here (lib/pax-anomalies.ts).
// The master directory is corrected in the intranet's PAX editor: its audit and clash rules live there, so this page only reports. Every IMS admin and system admin may do it by default, until the HOD of C&IT withdraws it (lib/paxRights.ts, my rule 2026-12-22).
// A person who may sees whole cards that are buttons: they open the intranet in a new tab and ASK it to open the editor (dsp-shared/paxFix): signed in there, the editor opens by itself, filled in where it can be; not signed in, the sign-in window comes up first.
// A person whose right was withdrawn sees the same cards as plain information, with the reason.
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { MANAGE_PAX_QUESTION, intranetAskLink } from "dsp-shared/paxFix";
import { BackButton, Button, EmptyState, PageHeader } from "@/components/ui";
import { IntranetLink } from "@/components/pax/IntranetLink";
import { PaxCheckBody } from "@/components/pax/PaxCheckBody";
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
  const mayOpenEditor = state.phase === "ready" && state.right === "yes" && state.intranetUrl;
  return (
    <div className="space-y-6">
      <PageHeader
        back={<BackButton onClick={goBack} />}
        title="PAX directory check"
        subtitle="Where the PAX numbers people typed when raising incidents do not agree with the PAX directory"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {mayOpenEditor && <IntranetLink href={intranetAskLink(mayOpenEditor, MANAGE_PAX_QUESTION, ticketNo)}>Open the PAX editor</IntranetLink>}
            <Button variant="outline" onClick={reload} disabled={state.phase === "loading"}><RefreshCw className="size-4" aria-hidden />Refresh</Button>
          </div>
        }
      />
      <PaxCheckBody state={state} reload={reload} ticketNo={ticketNo} />
    </div>
  );
}
