// This file centralizes the logic for categorizing incidents.
import { DateTime } from "luxon";
import { SYSTEM_INCIDENT_TYPES } from "@/lib/constants";
import type { IncidentDTO, SessionUserLike } from "@/lib/types";

export type IncidentLike = {
  incidentType?: string | { name?: string | null } | null;
};

export const isSystemIncident = (incident?: IncidentLike | null): boolean => {
  if (!incident || !incident.incidentType) return false;

  const incidentTypeName =
    typeof incident.incidentType === "object"
      ? incident.incidentType.name
      : incident.incidentType;

  if (!incidentTypeName) return false;

  // ✅ FIX: The check is now case-insensitive.
  // It converts both the incoming type name and the values from your
  // constants to lowercase before comparing them.
  const lowerCaseTypeName = incidentTypeName.toLowerCase();
  return SYSTEM_INCIDENT_TYPES.some(
    (systemType) => systemType.toLowerCase() === lowerCaseTypeName
  );
};

const getDateFromReportedOn = (reportedOnValue: string | Date | null | undefined): DateTime | null => {
  if (reportedOnValue instanceof Date) {
    const dt = DateTime.fromJSDate(reportedOnValue, { zone: "Asia/Kolkata" });
    return dt.isValid ? dt : null;
  }
  if (typeof reportedOnValue !== "string") return null;
  try {
    const date = DateTime.fromISO(reportedOnValue, { zone: "Asia/Kolkata" });
    return date.isValid ? date : null;
  } catch {
    return null;
  }
};

export interface FilterIncidentsCriteria {
  dateRange?: { start?: DateTime | null; end?: DateTime | null };
  shift?: string;
  status?: string;
  incidentId?: string;
  priority?: string;
  incidentType?: string;
  department?: string;
  requestor?: string;
}

export const filterIncidents = (
  incidents: IncidentDTO[],
  criteria: FilterIncidentsCriteria,
  user?: SessionUserLike | null
): IncidentDTO[] => {
  return incidents.filter((incident) => {
    if (user?.role === "network_amc" && incident.status === "New") {
      return false;
    }

    const reportedDate = getDateFromReportedOn(incident.reportedOn);
    if (!reportedDate) return false;

    if (criteria.dateRange?.start && criteria.dateRange?.end) {
      const start = criteria.dateRange.start.startOf("day");
      const end = criteria.dateRange.end.endOf("day");

      if (reportedDate < start || reportedDate > end) {
        return false;
      }
    }

    if (
      criteria.shift &&
      criteria.shift !== "any" &&
      criteria.shift !== "All"
    ) {
      const hour = reportedDate.hour;
      const shift = criteria.shift;
      if (shift === "A" && !(hour >= 6 && hour < 14)) return false;
      if (shift === "B" && !(hour >= 14 && hour < 22)) return false;
      if (shift === "C" && !(hour >= 22 || hour < 6)) return false;
    }

    if (criteria.status === "open") {
      if (incident.status !== "New" && incident.status !== "Processed")
        return false;
    } else if (criteria.status && criteria.status !== "any") {
      if (incident.status !== criteria.status) return false;
    }

    if (user) {
      const idMatch = criteria.incidentId
        ? incident.id.toString().includes(criteria.incidentId)
        : true;
      const priorityMatch =
        criteria.priority && criteria.priority !== "any"
          ? incident.priority === criteria.priority
          : true;
      const typeMatch =
        criteria.incidentType && criteria.incidentType !== "any"
          ? incident.incidentType?.name === criteria.incidentType
          : true;
      const departmentMatch =
        criteria.department && criteria.department !== "any"
          ? incident.requestor?.department?.name === criteria.department
          : true;
      let requestorMatch = true;
      if (
        (user.role === "admin" || user.role === "sys_admin") &&
        criteria.requestor
      ) {
        requestorMatch = Boolean(
          incident.requestor?.name
            ?.toLowerCase()
            .includes(criteria.requestor.toLowerCase())
        );
      }

      if (
        !(
          idMatch &&
          requestorMatch &&
          priorityMatch &&
          typeMatch &&
          departmentMatch
        )
      )
        return false;
    }

    return true;
  });
};
