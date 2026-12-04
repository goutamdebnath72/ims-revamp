// lib/sap-id-guard.ts
//
// Validates that an arbitrary Multi-User SAP Login ID does not match a SAIL Personal Number
// (either standard SAIL P/No pattern like D001212 or any employee's recorded sailPNo).

import { hasIntranetSailPNo } from "@/lib/employeeDirectory";
import { findUserBySailPNo } from "@/lib/imsRepoTypeorm";

export const SAIL_PNO_PATTERN = /^[A-Za-z]\d{6}$/;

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
