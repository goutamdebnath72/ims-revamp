"use client";

// components/NewIncidentAlert.tsx
//
// THE SOUND AND THE CORNER MESSAGE WHEN A NEW INCIDENT ARRIVES, on whatever page a signed-in admin (general incidents) or super-admin (system incidents) has open. Draws nothing.
// It asks the server for the latest incidents every 15 seconds on its OWN request, independent of the dashboard's shift/date/category filters, and keeps asking while the tab is in the background (the admins leave the portal open all shift). What counts as new and for whom: lib/new-incident-alert.ts.
import * as React from "react";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { DateTime } from "luxon";
import useSound from "@/hooks/useSound";
import { NotificationContext } from "@/context/NotificationContext";
import { jsonFetcher } from "@/lib/fetcher";
import { USER_ROLES } from "@/lib/constants";
import { isReferredToSpAdmin } from "@/lib/sp-admin-referral";
import { ALERT_POLL_MS, ALERT_WINDOW_HOURS, alertCategory, nextAlerts } from "@/lib/new-incident-alert";
import type { IncidentDTO, IncidentListResponse } from "@/lib/types";

export function NewIncidentAlert() {
  const { data: session, status } = useSession();
  const { showNotification } = React.useContext(NotificationContext);
  const user = session?.user;
  const role = user?.role;
  const listens = status === "authenticated" && (role === USER_ROLES.ADMIN || role === USER_ROLES.SYS_ADMIN);
  const seen = React.useRef<Set<string> | null>(null);
  const warnedBlocked = React.useRef(false);

  const play = useSound("/notification.mp3", {
    enabled: listens,
    onBlocked: () => {
      if (warnedBlocked.current) return;
      warnedBlocked.current = true;
      showNotification({ title: "Sound is off", message: "The browser blocked the new-incident sound. Click anywhere on the page once to switch it on." }, "warning");
    },
  });

  // The dates are worked out at every ask (not once), so a page left open past midnight or a shift change keeps looking at "now".
  const key = listens ? `new-incident-alert:${alertCategory(role)}` : null;
  const { data } = useSWR<IncidentDTO[] | IncidentListResponse>(
    key,
    () => {
      const now = DateTime.local().setZone("Asia/Kolkata");
      const params = new URLSearchParams({ category: alertCategory(role), startDate: now.minus({ hours: ALERT_WINDOW_HOURS }).toISO() ?? "", endDate: now.plus({ hours: 1 }).toISO() ?? "" });
      return jsonFetcher<IncidentDTO[] | IncidentListResponse>(`/api/incidents/admin-dashboard?${params}`);
    },
    { refreshInterval: ALERT_POLL_MS, refreshWhenHidden: true, revalidateOnFocus: true, dedupingInterval: 5000 },
  );

  // A different person on this browser starts from a fresh baseline.
  React.useEffect(() => {
    seen.current = null;
  }, [user?.id]);

  React.useEffect(() => {
    if (!data) return;
    const incidents = Array.isArray(data) ? data : data.incidents || [];
    const step = nextAlerts(seen.current, incidents, { id: user?.id, ticketNo: user?.ticketNo, role });
    seen.current = step.seen;
    if (step.announce.length === 0) return;
    play();
    for (const incident of step.announce) {
      const referred = isReferredToSpAdmin(incident);
      showNotification({ title: referred ? `Incident Referred To You: ${incident.id}` : `New Incident Raised: ${incident.id}`, message: `Type: ${incident.incidentType?.name ?? ""}` }, "info");
    }
  }, [data, user?.id, user?.ticketNo, role, play, showNotification]);

  return null;
}
