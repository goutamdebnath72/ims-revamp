"use client";

import { jsonFetcher } from "@/lib/fetcher";
import React, {
  createContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useContext,
} from "react";
import useSWR from "swr";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { DateTime } from "luxon";
import useSound from "@/hooks/useSound";
import { NotificationContext } from "@/context/NotificationContext";
import { useLoading } from "@/context/LoadingContext"; // 1. Import the global loading hook
import { isSystemIncident } from "@/lib/incident-helpers";
import { USER_ROLES } from "@/lib/constants";
import type { IncidentDTO, IncidentListResponse, SessionUserLike } from "@/lib/types";

export interface DashboardFilters {
  dateRange: { start: DateTime | null; end: DateTime | null };
  shift: string;
  category?: string;
  incidentTypeFilter?: string;
}

export interface DashboardFilterContextValue {
  filters: DashboardFilters;
  setFilters: React.Dispatch<React.SetStateAction<DashboardFilters>>;
  resetFilters: () => void;
  incidents: IncidentDTO[];
  isLoading: boolean;
  error: unknown;
  refetchIncidents: () => void;
}

export const DashboardFilterContext = createContext<DashboardFilterContextValue>({
  filters: { dateRange: { start: null, end: null }, shift: "All", category: "general" },
  setFilters: () => {},
  resetFilters: () => {},
  incidents: [],
  isLoading: false,
  error: undefined,
  refetchIncidents: () => {},
});

const fetcher = jsonFetcher;

const getCurrentShift = (): "A" | "B" | "C" => {
  const hour = DateTime.local().setZone("Asia/Kolkata").hour;
  if (hour >= 6 && hour < 14) return "A";
  if (hour >= 14 && hour < 22) return "B";
  return "C";
};

const createInitialState = (user?: SessionUserLike | null): DashboardFilters => {
  const now = DateTime.local().setZone("Asia/Kolkata");
  const today = { start: now.startOf("day"), end: now.endOf("day") };

  if (user?.role === "admin") {
    return { dateRange: today, shift: getCurrentShift() };
  }
  if (user?.role === "sys_admin") {
    return { dateRange: today, shift: "All", category: "general" };
  }
  return {
    dateRange: { start: null, end: null },
    shift: "All",
    category: "general",
  };
};

const getApiEndpointForRole = (role?: string): string => {
  switch (role) {
    case USER_ROLES.ADMIN:
    case USER_ROLES.SYS_ADMIN:
      return "/api/incidents/admin-dashboard";
    case USER_ROLES.TELECOM_USER:
      return "/api/incidents/telecom-dept";
    case USER_ROLES.ETL:
      return "/api/incidents/etl-dept";
    case USER_ROLES.NETWORK_AMC:
      return "/api/incidents/network-amc";
    default:
      return "/api/incidents";
  }
};

export function DashboardFilterProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, status: sessionStatus } = useSession();
  const user = session?.user;
  const [filters, setFilters] = useState<DashboardFilters>(() => createInitialState(user));
  const { setIsLoading } = useLoading(); // 2. Get the global setIsLoading function

  const lastUserId = useRef<string | undefined>(user?.id);

  const resetFilters = useCallback(() => {
    setFilters(createInitialState(user));
  }, [user]);

  useEffect(() => {
    if (user?.id !== lastUserId.current) {
      setFilters(createInitialState(user));
      lastUserId.current = user?.id;
    }
  }, [user, sessionStatus]);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.shift && filters.shift !== "All") {
      params.append("shift", filters.shift);
    }
    if (filters.dateRange?.start) {
      const iso = filters.dateRange.start.toISO();
      if (iso) params.append("startDate", iso);
    }
    if (filters.dateRange?.end) {
      // The picker gives midnight; the end date must include its whole day.
      const iso = filters.dateRange.end.endOf("day").toISO();
      if (iso) params.append("endDate", iso);
    }
    if (filters.category) {
      params.append("category", filters.category);
    }
    return params.toString();
  }, [filters]);

  const baseEndpoint = getApiEndpointForRole(user?.role);
  const SWR_URL =
    sessionStatus === "authenticated"
      ? `${baseEndpoint}?${buildQueryString()}`
      : null;

  const previousIncidentsRef = useRef<{ key: string | null; incidents: IncidentDTO[] } | null>(null);
  const playNotificationSound = useSound("/notification.mp3");
  const { showNotification } = useContext(NotificationContext);

  const { data, error, isLoading, mutate } = useSWR<IncidentDTO[] | IncidentListResponse>(SWR_URL, fetcher, {
    refreshInterval:
      user?.role === "admin" || user?.role === "sys_admin" ? 15000 : 0,
    revalidateOnFocus: !(user?.role === "admin" || user?.role === "sys_admin"),
    onSuccess: (respData, key) => {
      const currentIncidents = Array.isArray(respData)
        ? respData
        : respData?.incidents || [];
      // A response for ANOTHER key (shift, dates, category changed) is a new baseline: its "New" incidents are not newly raised.
      if (previousIncidentsRef.current === null || previousIncidentsRef.current.key !== key) {
        previousIncidentsRef.current = {
          key,
          incidents: currentIncidents,
        };
        return;
      }
      const previousIncidents = previousIncidentsRef.current.incidents;
      const previousIds = new Set(previousIncidents.map((i) => i.id));
      const newIncidents = currentIncidents.filter(
        (i) => !previousIds.has(i.id)
      );
      if (newIncidents.length > 0) {
        newIncidents.forEach((incident) => {
          if (incident.status !== "New") return;
          let shouldNotify = false;
          const isSysIncident = isSystemIncident(incident);
          if (user?.role === "admin" && !isSysIncident) shouldNotify = true;
          else if (user?.role === "sys_admin" && isSysIncident)
            shouldNotify = true;
          if (shouldNotify) {
            playNotificationSound();
            showNotification(
              {
                title: `New Incident Raised: ${incident.id}`,
                message: `Type: ${incident.incidentType?.name ?? ""}`,
              },
              "info"
            );
          }
        });
      }
      previousIncidentsRef.current = {
        key,
        incidents: currentIncidents,
      };
    },
  });

  // 3. This effect syncs the local SWR loading state with our top progress indicator
  useEffect(() => {
    if (pathname !== "/login") {
      setIsLoading(isLoading);
    }
  }, [isLoading, pathname, setIsLoading]);

  const incidents = useMemo(
    () => (Array.isArray(data) ? data : data?.incidents || []),
    [data]
  );

  const refetchIncidents = useCallback(() => {
    mutate();
  }, [mutate]);

  const value = useMemo(
    () => ({
      filters,
      setFilters,
      resetFilters,
      incidents,
      // We no longer need to pass SWR's isLoading state to consumers
      isLoading: false,
      error,
      refetchIncidents,
    }),
    [filters, setFilters, resetFilters, incidents, error, refetchIncidents]
  );

  return (
    <DashboardFilterContext.Provider value={value}>
      {children}
    </DashboardFilterContext.Provider>
  );
}
