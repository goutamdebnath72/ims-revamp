// lib/db/paxDirectoryPort.ts
//
// The replaceable "PAX directory" interface. The ONE master list of PAX numbers is kept by the HOD of C&IT (and the people the HOD delegates) in the intranet's PAX panel; IMS only READS it, through this port, so a different database only swaps the adapter behind it.
import type { PaxDirectoryRow } from "dsp-shared/paxMatch";

export interface PaxDirectoryPort {
  /** Every line of the directory: department, place (may be empty) and number. */
  listPax(): Promise<PaxDirectoryRow[]>;
  /** Has the HOD withdrawn this person's right to change the PAX directory (the default right of an IMS admin or super admin)? Throws when the withdrawal list cannot be read (the intranet's sql 36 has not been run). */
  paxRightWithdrawn(ticketNo: string): Promise<boolean>;
}
