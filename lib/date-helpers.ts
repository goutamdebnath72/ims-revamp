import { DateTime } from "luxon";
import { shiftOfHour, shiftStamps, type ShiftStamps } from "@/lib/shift-day";

const timeZone = "Asia/Kolkata";

/**
 * Gets the current shift letter (A, B, or C) based on the current time in IST.
 */
export const getCurrentShift = (): "A" | "B" | "C" => {
  const nowInIST = DateTime.now().setZone(timeZone);
  return shiftOfHour(nowInIST.hour); // A 6:00-13:59, B 14:00-21:59, C 22:00-5:59 (India time)
};

/** The numbers and times a new incident is stamped with (the rules are in lib/shift-day.ts). */
export function getShiftTimestamps(now: DateTime = DateTime.now()): ShiftStamps {
  return shiftStamps(now);
}
