// components/search/results/shared.ts
// What every way of drawing the results needs: how a row opens its incident, and its time in Indian time.
import { useRouter } from "next/navigation";
import { DateTime } from "luxon";
import { useLoading } from "@/context/LoadingContext";
import { SEARCH_ZONE } from "@/lib/search-rules";
import { warmIncident } from "@/lib/incident-warm";

export const when = (value: string | Date) => (value instanceof Date ? DateTime.fromJSDate(value) : DateTime.fromISO(String(value))).setZone(SEARCH_ZONE);

/** The opener of an incident: shows the page's loading bar, then goes to the incident. */
export function useOpenIncident() {
  const router = useRouter();
  const { setIsLoading } = useLoading();
  return (id: string) => { setIsLoading(true); warmIncident(id); router.push(`/incidents/${id}`); };
}

/** A place as the lists print it: all capitals (the owner's rule; people typed "office", "Shift office", "BF" in every case). Only what is shown changes, never the stored text. */
export const placeLabel = (place: string | null | undefined): string => String(place ?? "").trim().toLocaleUpperCase("en-IN");
