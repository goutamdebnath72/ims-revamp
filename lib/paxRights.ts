// lib/paxRights.ts
//
// MAY THIS ADMIN CHANGE THE PAX DIRECTORY? (owner's decision, 2026-12-22.) Every IMS admin and super admin may, by default; the HOD of C&IT can withdraw it from anyone in the intranet's PAX editor (its "Authorised people" tab). The intranet decides the right itself
// (dsp-intranet src/lib/pax/admin/defaultHolders.ts); IMS only asks whether it was withdrawn, so a card of the PAX directory check shows a button to the person who can use it and only the information to the person who cannot.
//   yes        he may: the card opens the intranet's PAX editor
//   withdrawn  the HOD withdrew it from him: the card only informs
//   unknown    the list of withdrawals cannot be read (the intranet's sql 36 has not been run): I never offer a button on doubt
// The page is for the admin and the system admin only (the route and the page check that); this decides only the button.
import { getPaxDirectory } from "./db";

export type PaxRight = "yes" | "withdrawn" | "unknown";

export async function paxRightOf(ticketNo: string | null | undefined): Promise<PaxRight> {
  const t = String(ticketNo ?? "").trim();
  if (!t) return "unknown";
  try {
    return (await getPaxDirectory().paxRightWithdrawn(t)) ? "withdrawn" : "yes";
  } catch (err) {
    console.warn("[PAX RIGHT] the list of withdrawn rights cannot be read (run the intranet's sql 36):", err instanceof Error ? err.message : err);
    return "unknown";
  }
}
