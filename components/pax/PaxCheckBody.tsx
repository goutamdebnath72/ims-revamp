// components/pax/PaxCheckBody.tsx
// WHAT THE PAX CHECK PAGE SHOWS UNDER ITS HEADING, for each state of usePaxCheck: the loading cards, "could not be made", "cannot be read yet", "everything agrees", or the sentence and the cards. The page (app/(main)/pax-check/page.tsx) only puts the pieces together.
import * as React from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { Button, EmptyState, Skeleton } from "@/components/ui";
import { PaxAnomalyList } from "@/components/pax/PaxAnomalyList";
import { PaxCardDeleteDialog } from "@/components/pax/lazyPaxCardDeleteDialog";
import { waitingCount, type PaxCheckState, type PaxReady } from "@/components/pax/paxCheckState";
import type { PaxAnomaly } from "@/lib/pax-anomalies";
import type { PaxRight } from "@/lib/paxRights";

/** The grid every state draws into (the cards and the loading cards share it, so nothing moves when the cards arrive). */
export const PAX_GRID = "grid grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-4";

/** The sentence above the cards: what pressing a card does, or why it does nothing. */
const SENTENCE: Record<PaxRight, string> = {
  yes: "To correct the directory, press a card: the PAX editor opens in the intranet, in a new tab, with the number and the place filled in where it can. You sign in to the intranet if you are not signed in already.",
  withdrawn: "The HOD of C&IT has withdrawn your right to change the PAX directory, so these cards are for your information. Please ask another admin, or the HOD, to correct them.",
  unknown: "Your right to change the PAX directory cannot be checked just now, so these cards are for your information. Please try again a little later.",
};

export function PaxCheckSkeleton() {
  return (
    <div role="status" aria-label="Checking the PAX numbers" className={PAX_GRID}>
      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 w-full rounded-2xl" />)}
    </div>
  );
}

function Cards({ state, ticketNo }: { state: PaxReady; ticketNo: string | null }) {
  const waiting = waitingCount(state);
  const [deleting, setDeleting] = React.useState<PaxAnomaly | null>(null); // the card the bin was pressed on; the question is one window for the whole page
  return (
    <>
      <p className="max-w-[48rem] text-sm leading-relaxed text-ink-soft">
        {waiting} {waiting === 1 ? "number differs" : "numbers differ"}. {SENTENCE[state.right]} The bin on a card deletes it for every admin; nothing else changes.
      </p>
      <PaxAnomalyList anomalies={state.anomalies} leaving={state.leaving} intranet={state.intranetUrl} ticketNo={ticketNo} right={state.right} onDelete={setDeleting} />
      <PaxCardDeleteDialog open={deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }} />
    </>
  );
}

export function PaxCheckBody({ state, reload, ticketNo }: { state: PaxCheckState; reload: () => void; ticketNo: string | null }) {
  switch (state.phase) {
    case "loading":
      return <PaxCheckSkeleton />;
    case "error":
      return <EmptyState tone="amber" icon={<TriangleAlert />} title="The check could not be made" level={2} actions={<Button variant="outline" onClick={reload}>Try again</Button>}>Something went wrong while reading the numbers. Please try again.</EmptyState>;
    case "unreadable":
      return <EmptyState tone="amber" icon={<TriangleAlert />} title="The PAX directory cannot be read yet" level={2}>The database owner has to run sql/postgres/09_pax_directory_read.sql once. Until then nothing can be compared.</EmptyState>;
    case "ready":
      return state.anomalies.length === 0
        ? <EmptyState icon={<CheckCircle2 />} title="Everything agrees with the directory" level={2}>Every PAX number used so far in the Raise form is in the PAX directory for its place.</EmptyState>
        : <Cards state={state} ticketNo={ticketNo} />;
  }
}
