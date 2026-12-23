"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  PlusCircle,
} from "lucide-react";
import { DashboardFilterContext } from "@/context/DashboardFilterContext";
import { NotificationContext } from "@/context/NotificationContext";
import RaiseIncidentForm, {
  type RaiseIncidentPayload,
} from "@/components/RaiseIncidentForm";
import { BackButton, Button } from "@/components/ui";
import useBack from "@/hooks/useBack";
import { useSingleFlight } from "@/hooks/useSingleFlight";
import { FollowUpNote } from "@/components/raise/FollowUpNote";
import { uploadImages } from "@/components/raise/uploadImages";
import type { PreparedImage } from "@/components/raise/types";
import { needsFollowUpNote } from "@/lib/follow-up-note";
import { useLoading } from "@/context/LoadingContext";
import type { IncidentDTO } from "@/lib/types";
import { warmIncident } from "@/lib/incident-warm";

export default function RaiseIncidentPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { showNotification } = React.useContext(NotificationContext);
  const { refetchIncidents } = React.useContext(DashboardFilterContext);

  // One submission at a time: the button is off the moment it is pressed (and a second press or Enter does nothing), until the answer is in.
  const { busy: isSubmitting, run: runOnce } = useSingleFlight();
  const [noteClosed, setNoteClosed] = React.useState(false);
  const [submittedIncidentId, setSubmittedIncidentId] = React.useState<
    string | null
  >(null);
  const [wasEssReset, setWasEssReset] = React.useState(false);
  const { setIsLoading } = useLoading();
  const goBack = useBack("/");

  const user = session?.user;
  if (status === "loading") return null;
  if (!user) {
    return (
      <div className="glass rounded-3xl p-6 text-center text-base font-semibold text-ink">
        Unauthorized
      </div>
    );
  }

  const handleFormSubmit = (formData: RaiseIncidentPayload, images: PreparedImage[] = []) => runOnce(async () => {
    try {
      const response = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const errBody = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(errBody?.error || "Server responded with an error");
      }

      const newIncident: IncidentDTO = await response.json();
      fetch("/api/raise-draft", {
        method: "DELETE",
        credentials: "same-origin",
      }).catch(() => {});
      setWasEssReset(formData.incidentType?.toLowerCase() === "ess password");
      setSubmittedIncidentId(newIncident.id);
      if (refetchIncidents) {
        refetchIncidents();
      }

      // no toast on success: the card in the middle of the page says it all (the incident number, and for an ESS password reset the e-mail note)

      // The optional pictures follow the incident, one request each; a failure never undoes the incident, it is only said.
      if (images.length > 0) {
        const { failed, reason } = await uploadImages(newIncident.id, images);
        if (failed > 0) {
          showNotification(
            {
              title: "Incident raised",
              message: `${failed === 1 ? "One picture" : `${failed} pictures`} could not be attached${reason ? `: ${reason}` : "."} You can describe it in a comment on the incident.`,
            },
            "warning"
          );
        }
      }
    } catch (error) {
      showNotification(
        {
          title: "Error",
          message:
            error instanceof Error
              ? error.message
              : "Failed to submit incident. Please try again.",
        },
        "error"
      );
      console.error(error);
    }
  });

  const handleViewDetails = () => {
    if (!submittedIncidentId) return;
    setIsLoading(true);
    warmIncident(submittedIncidentId);
    router.push(`/incidents/${submittedIncidentId}`);
  };

  const handleRaiseAnother = () => {
    setSubmittedIncidentId(null);
    setWasEssReset(false);
    setNoteClosed(false);
  };

  return (
    <div className="space-y-6">
      {/* Modern Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <BackButton onClick={goBack} />
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-[0_0.5rem_1.5rem_-0.35rem_rgb(14_165_233/0.65)] ring-1 ring-white/25">
            <FilePlus2 className="size-6" />
          </span>
          <div>
            <h1 className="font-heading text-[1.6rem] font-extrabold leading-tight tracking-tight text-ink sm:text-[1.85rem]">
              Raise a New Incident
            </h1>
            <p className="mt-0.5 text-[0.875rem] font-medium text-ink-soft">
              Log a support ticket with classification, priority, and contact
              details
            </p>
          </div>
        </div>
      </header>

      {submittedIncidentId ? (
        <>
        <section className="relative mx-auto max-w-[44rem] overflow-hidden rounded-[2rem] border border-emerald-500/30 bg-gradient-to-br from-emerald-50/95 via-white/92 to-white/98 p-8 text-center shadow-[0_1px_0_rgb(255_255_255/0.85)_inset,0_1.35rem_3rem_-1rem_rgb(16_185_129/0.25)] backdrop-blur-xl sm:p-10 dark:border-emerald-400/30 dark:from-emerald-950/65 dark:via-[#0d2236]/92 dark:to-[#071522]/95 dark:shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_1.5rem_3.25rem_-1rem_rgb(0_0_0/0.8)]">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent"
          />

          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/35 dark:bg-emerald-400/20 dark:text-emerald-300 dark:ring-emerald-400/45">
            <CheckCircle2 className="size-8" />
          </div>

          <h2 className="mt-5 font-heading text-[1.5rem] font-extrabold tracking-tight text-ink">
            Incident Submitted Successfully
          </h2>
          <p className="mt-2 text-[0.9375rem] text-ink-soft">
            {wasEssReset
              ? "The user will be notified via email once their ESS password reset is processed."
              : "Your request has been logged and routed to the support queue."}
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 font-mono text-[0.9375rem] font-bold text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-300">
            Incident ID: #{submittedIncidentId}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Button
              variant="primary"
              size="lg"
              onClick={handleViewDetails}
              className="gap-2"
            >
              <span>View Incident Details</span>
              <ArrowRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={handleRaiseAnother}
              className="gap-2"
            >
              <PlusCircle className="size-4" />
              <span>Raise Another Incident</span>
            </Button>
          </div>
        </section>

        {/* my rule, 2026-12-23: the reminder sits BELOW the success message, full page width as before, so its two messages stand side by side */}
        {needsFollowUpNote(user.role) && !noteClosed && <FollowUpNote onClose={() => setNoteClosed(true)} />}
        </>
      ) : (
        <RaiseIncidentForm
          onSubmit={handleFormSubmit}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
}
