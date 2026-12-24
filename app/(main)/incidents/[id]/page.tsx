// app/(main)/incidents/[id]/page.tsx
//
// THE PAGE OF ONE INCIDENT. It only puts its pieces together; each has one job and its own file:
//   components/incident/useIncidentPage.ts        fetch, update, resolve, edit a comment (what is sent: lib/incident-update.ts)
//   lib/incident-view-rules.ts                    who may see and do what (pure, tested)
//   components/incident/details/*                 the top (IncidentHero), how it was raised (RaiseStory), the history (AuditThread), the facts (DetailsPanel)
//   components/incident/action/*                  the "take action" card and the requestor's confirmation
//   components/incident/dialogs/*                 every dialog, behind one value (IncidentDialogs), downloaded when the first one opens (lazyIncidentDialogs.ts)
// Wide screens (the page's own width, 56 rem, a container query) show the history and the form on the left and the facts beside them; narrower ones show one of the two at a time, chosen with a switch.
"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { FileQuestion, TriangleAlert } from "lucide-react";
import { Button, EmptyState, SegmentedControl, Skeleton } from "@/components/ui";
import { IncidentHero } from "@/components/incident/details/IncidentHero";
import { ContactNotice } from "@/components/incident/ContactNotice";
import { OnBehalfBanner } from "@/components/incident/OnBehalfBanner";
import { onBehalfView } from "@/lib/on-behalf";
import { AuditThread } from "@/components/incident/details/AuditThread";
import { DetailsPanel } from "@/components/incident/details/DetailsPanel";
import { RaiseStory } from "@/components/incident/details/RaiseStory";
import { ActionPanel } from "@/components/incident/action/ActionPanel";
import { AdminResolvedCard } from "@/components/incident/action/AdminResolvedCard";
import { ReopenClosedCard } from "@/components/incident/action/ReopenClosedCard";
import { ResolvedCard } from "@/components/incident/action/ResolvedCard";
import { IncidentDialogs, type OpenDialog } from "@/components/incident/dialogs/lazyIncidentDialogs";
import { useIncidentPage } from "@/components/incident/useIncidentPage";
import useBack from "@/hooks/useBack";
import { cn } from "dsp-shared/cn";
import { DIALOG_CONTEXTS, INCIDENT_STATUS } from "@/lib/constants";
import { visibleTrail } from "@/lib/field-report";
import { actionFormKind, formDisabled, viewerFlags } from "@/lib/incident-view-rules";
import type { ReferralSubmitPayload } from "@/lib/referral-tasks";

type Side = "activity" | "details";

export default function IncidentDetailsPage() {
  const params = useParams<{ id: string }>();
  const goBack = useBack("/search");
  const { user, incident, error, isLoading, resolvingNow, trailRef, update, resolve, fileReport, correctReport, recordTroubleshooting, referToVendor, referToSpAdmin, editComment, afterPasswordReset } = useIncidentPage(params.id);
  const [dialog, setDialog] = React.useState<OpenDialog>(null);
  const [side, setSide] = React.useState<Side>("activity");

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading the incident" className="space-y-6">
        <Skeleton className="h-44 w-full rounded-3xl" />
        <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)]">
          <Skeleton className="h-96 w-full rounded-3xl" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      </div>
    );
  }
  if (error) {
    return <EmptyState tone="amber" icon={<TriangleAlert />} title="The incident could not be loaded" level={2} actions={<Button variant="outline" onClick={goBack}>Go back</Button>}>Something went wrong while loading it. Please try again.</EmptyState>;
  }
  if (!incident) {
    return <EmptyState icon={<FileQuestion />} title="Incident not found" level={2} actions={<Button variant="outline" onClick={goBack}>Go back</Button>}>{`The incident with ID "${params.id}" could not be found.`}</EmptyState>;
  }

  const flags = viewerFlags(user, incident, resolvingNow);
  const kind = actionFormKind(flags);
  const held = formDisabled(flags, incident);
  const open = (d: OpenDialog) => setDialog(d);
  const referral = (team: "telecom" | "etl", p: ReferralSubmitPayload) => update(team === "telecom" ? { telecomTasks: p.tasks, comment: p.comment } : { etlTasks: p.tasks, comment: p.comment });

  return (
    <div className="@container space-y-6">
      <IncidentHero incident={incident} onBack={goBack} />
      <OnBehalfBanner view={onBehalfView(user, incident)} />
      {/* how to reach the person: the admin and sup-admin from the start, a vendor / Telecom / ETL once it is referred to them (they cannot open it before); not the person himself */}
      {!flags.isRequestor && (flags.isAdmin || flags.isAssignedAMC || flags.isTelecomUser || flags.isEtlUser) && <ContactNotice incident={incident} />}

      <SegmentedControl<Side> label="Show" value={side} onChange={setSide} className="@4xl:hidden" options={[{ value: "activity", label: "Audit trail & actions" }, { value: "details", label: "Full details" }]} />

      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)] @4xl:items-start">
        <div className={cn("min-w-0 space-y-6", side === "details" && "hidden @4xl:block @4xl:space-y-6")}>
          {/* first: how it was raised, for the people who work on it open; for the person who raised it a closed line */}
          <RaiseStory incident={incident} onOpenDescription={() => open({ kind: "description" })} showImages={flags.isAdmin || flags.isRequestor} defaultOpen={flags.isAdmin || !flags.isRequestor} />
          <AuditThread ref={trailRef} incident={incident} trail={visibleTrail(incident.auditTrail)} onCommentEdit={editComment} />
          {flags.showActionArea && kind && (
            incident.status === INCIDENT_STATUS.CLOSED ? (
              // a closed incident: only the person who raised it can re-open it, for a limited time (lib/closing-rules.ts)
              flags.isRequestor ? <ReopenClosedCard incident={incident} onReopen={resolve} /> : null
            ) : flags.resolvedForYou ? (
              // Resolved is final: the person who raised it only sees it, and may re-open it if the problem comes back
              <ResolvedCard incident={incident} byYou={flags.resolvedByYou} onReopen={resolve} />
            ) : incident.status === INCIDENT_STATUS.RESOLVED && flags.isAdmin ? (
              <AdminResolvedCard incident={incident} />
            ) : (
              <ActionPanel
                incident={incident} kind={kind} held={held}
                showResetButton={flags.showResetButton} showSapResetButton={flags.showSapResetButton} canUserClose={flags.canUserClose} canUserAnswer={flags.canUserAnswer} callerSilent={flags.callerSilent}
                canReport={flags.canReport && !flags.isAdmin} onReport={fileReport} onCorrectReport={correctReport} onRecordTroubleshooting={recordTroubleshooting} onReferVendor={referToVendor}
                onUpdate={update}
                onOpenResolve={() => open({ kind: "resolve", context: flags.callerSilent ? DIALOG_CONTEXTS.ADMIN_RESOLVE_CLOSE : DIALOG_CONTEXTS.ADMIN_SOLUTION_GIVEN })}
                onAnswer={(mode) => open({ kind: "answer", mode })}
                onOpenReset={() => open({ kind: "ess" })} onOpenSapReset={() => open({ kind: "sap" })}
                onOpenTelecomReferral={() => open({ kind: "telecom" })} onOpenEtlReferral={() => open({ kind: "etl" })}
                canReferSpAdmin={flags.canReferToSpAdmin} onOpenSpAdminReferral={() => open({ kind: "spadmin" })} isSpAdmin={flags.isSpAdmin} referredToSpAdmin={flags.referredToSpAdmin}
              />
            )
          )}
        </div>
        <aside aria-label="Full details" className={cn("min-w-0 @4xl:thin-scroll @4xl:sticky @4xl:top-24 @4xl:max-h-[calc(100dvh-7rem)] @4xl:overflow-y-auto @4xl:pr-1", side === "activity" && "hidden @4xl:block")}>
          <DetailsPanel incident={incident} />
        </aside>
      </div>

      <IncidentDialogs open={dialog} onClose={() => setDialog(null)} incident={incident} onResolve={resolve} onReferral={referral} onReferSpAdmin={referToSpAdmin} onPasswordReset={afterPasswordReset} />
    </div>
  );
}
