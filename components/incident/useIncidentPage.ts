"use client";

// components/incident/useIncidentPage.ts
// THE DATA AND THE ACTIONS OF AN INCIDENT'S PAGE: fetch the incident (admins' pages refresh every 15 seconds), send an update, a resolution step or a comment edit, and show the answer. What is sent is built by lib/incident-update.ts. An update is shown at once (the new entry appears in the trail before the server answers) and put right if the server refuses it.
import * as React from "react";
import useSWR from "swr";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { NotificationContext } from "@/context/NotificationContext";
import { useLoading } from "@/context/LoadingContext";
import { jsonFetcher } from "@/lib/fetcher";
import { incidentUrl } from "@/lib/incident-warm";
import { AUDIT_ACTIONS } from "@/lib/constants";
import type { ReportInput } from "@/lib/field-report";
import type { AdminRecord } from "@/lib/troubleshooting";
import { buildUpdatePayload, resolutionPayload, type IncidentPatchPayload, type ResolutionInput, type UpdateInput } from "@/lib/incident-update";
import type { AuditEntryDTO, IncidentDTO } from "@/lib/types";
import type { AuditThreadHandle } from "./details/AuditThread";

async function patch(id: string, body: unknown, failure: string): Promise<IncidentDTO> {
  const response = await fetch(`/api/incidents/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error((error as { message?: string }).message || failure);
  }
  return response.json();
}

export function useIncidentPage(id: string | undefined) {
  const { showNotification } = React.useContext(NotificationContext);
  const { setIsLoading } = useLoading();
  const { data: session } = useSession();
  const router = useRouter();
  const user = session?.user;
  const isAdmin = user?.role === "admin" || user?.role === "sys_admin";
  const { data: incident, error, isLoading, mutate } = useSWR<IncidentDTO>(id ? incidentUrl(id) : null, jsonFetcher, { refreshInterval: isAdmin ? 15000 : 0, revalidateOnFocus: !isAdmin });
  const [resolvingNow, setResolvingNow] = React.useState(false);
  const trailRef = React.useRef<AuditThreadHandle | null>(null);

  React.useEffect(() => { setIsLoading(isLoading); }, [isLoading, setIsLoading]);
  // a new entry in the trail brings it into view
  const entries = incident?.auditTrail?.length;
  React.useEffect(() => { const t = setTimeout(() => trailRef.current?.scrollToBottom(), 0); return () => clearTimeout(t); }, [entries]);

  const ok = () => showNotification({ title: "Success", message: "Incident updated successfully." }, "success");
  const failed = (title: string, err: unknown, fallback: string) => showNotification({ title, message: err instanceof Error ? err.message : fallback }, "error");

  const update = async (data: UpdateInput) => {
    if (!incident || !id) return;
    const payload = buildUpdatePayload(incident, data);
    if (!payload) return;
    setIsLoading(true);
    const newEntry: AuditEntryDTO = { id: "optimistic-" + Math.random(), author: user?.name ?? "Unknown", action: payload.action || AUDIT_ACTIONS.ACTION_TAKEN, comment: payload.comment || `Incident Type changed to "${payload.newType}".`, timestamp: new Date().toISOString(), isEdited: false, incidentId: incident.id };
    mutate((cur) => cur && { ...cur, status: payload.status || cur.status, incidentType: payload.newType ? { id: cur.incidentType?.id ?? "", name: payload.newType } : cur.incidentType, isTypeLocked: payload.newType ? true : cur.isTypeLocked, auditTrail: [...(cur.auditTrail ?? []), newEntry] }, false);
    try {
      const saved = await patch(id, payload satisfies IncidentPatchPayload, "Failed to update incident");
      ok();
      mutate(saved, false);
    } catch (err) {
      failed("Update Failed", err, "Update failed");
      mutate();
    } finally {
      setIsLoading(false);
    }
  };

  const resolve = async (data: ResolutionInput) => {
    if (!id) return;
    const payload = resolutionPayload(data);
    if (!payload) return;
    setIsLoading(true);
    if (data.action !== "re_open") setResolvingNow(true);
    try {
      const saved = await patch(id, payload, "Failed to update incident");
      ok();
      mutate(saved, false);
    } catch (err) {
      failed("Update Failed", err, "Update failed");
      mutate();
    } finally {
      setResolvingNow(false);
      setIsLoading(false);
    }
  };

  // The report of a job (lib/field-report.ts). Telecom and ETL hand the incident back to C&IT with it, so it leaves their lists: they go back to the dashboard.
  const fileReport = async (report: ReportInput) => {
    if (!incident || !id) return;
    setIsLoading(true);
    try {
      const saved = await patch(id, { report }, "Failed to file the report");
      showNotification({ title: "Report filed", message: user?.role === "telecom_user" || user?.role === "etl" ? "Thank you. The incident is back with C&IT." : "The report has been added to the incident." }, "success");
      if (user?.role === "telecom_user" || user?.role === "etl") { router.replace("/"); return; }
      mutate(saved, false);
    } catch (err) {
      failed("Report not filed", err, "The report could not be filed");
    } finally {
      setIsLoading(false);
    }
  };

  // The team takes back its filed report, once: the old report is withdrawn at once and the form opens for the new one (lib/field-report.ts canCorrectReport).
  const correctReport = async () => {
    if (!incident || !id) return;
    setIsLoading(true);
    try {
      const saved = await patch(id, { correctReport: true }, "Failed to take back the report");
      mutate(saved, false);
    } catch (err) {
      failed("Report not taken back", err, "The report could not be taken back");
    } finally {
      setIsLoading(false);
    }
  };

  // The admin's troubleshooting by phone, and the referral to a vendor (lib/troubleshooting.ts): each is its own entry of the trail.
  const recordTroubleshooting = async (troubleshooting: AdminRecord) => {
    if (!incident || !id) return;
    setIsLoading(true);
    try {
      const saved = await patch(id, { troubleshooting } satisfies IncidentPatchPayload, "Failed to save the troubleshooting");
      showNotification({ title: "Saved", message: "The troubleshooting is on record. You may now refer the job." }, "success");
      mutate(saved, false);
    } catch (err) {
      failed("Not saved", err, "The troubleshooting could not be saved");
    } finally {
      setIsLoading(false);
    }
  };

  const referToVendor = async (to: "network_vendor" | "biometric_vendor") => {
    if (!incident || !id) return;
    setIsLoading(true);
    try {
      const saved = await patch(id, { referToVendor: to } satisfies IncidentPatchPayload, "Failed to refer the job");
      showNotification({ title: "Referred", message: "The vendor can now see this incident." }, "success");
      mutate(saved, false);
    } catch (err) {
      failed("Not referred", err, "The job could not be referred");
    } finally {
      setIsLoading(false);
    }
  };

  const referToSpAdmin = async (reason: string) => {
    if (!incident || !id) return;
    setIsLoading(true);
    try {
      const saved = await patch(id, { referToSpAdmin: true, comment: reason } satisfies IncidentPatchPayload, "Failed to refer the incident");
      showNotification({ title: "Referred", message: "The SP Admin will look after this incident now." }, "success");
      mutate(saved, false);
    } catch (err) {
      failed("Not referred", err, "The incident could not be referred");
    } finally {
      setIsLoading(false);
    }
  };

  const editComment = async (entryId: string, newComment: string) => {
    if (!incident || !id) return;
    setIsLoading(true);
    try {
      await patch(id, { action: AUDIT_ACTIONS.EDIT_COMMENT, entryId, newComment }, "Failed to edit comment");
      mutate();
    } catch (err) {
      failed("Edit Failed", err, "Edit failed");
    } finally {
      setIsLoading(false);
    }
  };

  const afterPasswordReset = () => { mutate(); showNotification({ title: "Success", message: "Password has been reset successfully." }, "success"); };

  return { user, incident, error, isLoading, resolvingNow, trailRef, update, resolve, fileReport, correctReport, recordTroubleshooting, referToVendor, referToSpAdmin, editComment, afterPasswordReset };
}
