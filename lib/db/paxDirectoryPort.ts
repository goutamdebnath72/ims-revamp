// lib/db/paxDirectoryPort.ts
//
// The replaceable "PAX directory" interface. The ONE master list of PAX numbers is kept by the HOD of C&IT (and the people the HOD delegates) in the intranet's PAX panel; IMS only READS it, through this port, so a different database only swaps the adapter behind it.
import type { PaxDirectoryRow } from "dsp-shared/paxMatch";

export interface PaxDirectoryPort {
  /** Every line of the directory: department, place (may be empty) and number. */
  listPax(): Promise<PaxDirectoryRow[]>;
}
