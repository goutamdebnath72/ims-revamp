// lib/sap-id-guard.ts
//
// Validates that an arbitrary Group User SAP Sign-in ID does not match a SAIL Personal Number
// (either standard SAIL P/No pattern like D001212 or any employee's recorded sailPNo).

import { hasIntranetSailPNo } from "@/lib/employeeDirectory";
import { findUserBySailPNo } from "@/lib/imsRepoTypeorm";
import { SAIL_PNO_PATTERN } from "@/lib/raise-rules";

export { SAIL_PNO_PATTERN };

export function matchesSailPNoPattern(candidate: string): boolean {
  return SAIL_PNO_PATTERN.test(candidate.trim());
}

export async function isRestrictedMultiSapId(candidate: string): Promise<boolean> {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  if (matchesSailPNoPattern(trimmed)) return true;

  const [imsUser, inIntranet] = await Promise.all([
    findUserBySailPNo(trimmed),
    hasIntranetSailPNo(trimmed),
  ]);
  return Boolean(imsUser || inIntranet);
}
