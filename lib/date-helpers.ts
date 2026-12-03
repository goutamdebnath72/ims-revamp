import { DateTime } from "luxon";

const timeZone = "Asia/Kolkata";

/**
 * Gets the current shift letter (A, B, or C) based on the current time in IST.
 */
export const getCurrentShift = (): "A" | "B" | "C" => {
  const nowInIST = DateTime.now().setZone(timeZone);
  const currentHour = nowInIST.hour;

  if (currentHour >= 6 && currentHour < 14) return "A"; // 6:00 AM to 1:59 PM IST
  if (currentHour >= 14 && currentHour < 22) return "B"; // 2:00 PM to 9:59 PM IST
  return "C"; // 10:00 PM to 5:59 AM IST
};

export function getShiftTimestamps(): {
  idTimestamp: string;
  reportedOnObject: Date;
  shiftDateObject: Date;
} {
  const nowInIST = DateTime.now().setZone(timeZone);

  // Determine the logical date for the shift (handles C-Shift after midnight)
  let logicalDate = nowInIST;
  if (nowInIST.hour < 6) {
    // Up to 5:59 AM belongs to the previous day's shift
    logicalDate = nowInIST.minus({ days: 1 });
  }

  // Generate the required timestamp strings and date objects
  const idTimestamp = logicalDate.toFormat("yyyyMMddHHmmss");
  const reportedOnObject = nowInIST.toJSDate(); // Get the ACTUAL time as a Date object
  const shiftDateObject = logicalDate.toJSDate(); // Keep the LOGICAL time for the shiftDate field
  return { idTimestamp, reportedOnObject, shiftDateObject };
}
