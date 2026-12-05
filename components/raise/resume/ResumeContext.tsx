"use client";

// components/raise/resume/ResumeContext.tsx
//
// What a "your work is saved" notice needs to know, handed down by whoever owns the draft (RaiseIncidentForm today).
// A context, so the troubleshooters in between pass NOTHING down, and any other form with auto-save can reuse the notice by providing the same value.

import * as React from "react";
import type { SaveFailure, SaveState } from "@/lib/resumeCopy";

export interface ResumeContextValue {
  /** Is the draft on the server right now? */
  saveState: SaveState;
  /** When saveState is "error": was it the connection or the server? Null otherwise. */
  saveFailure: SaveFailure | null;
  /** When the server last stored it (ISO time), if it has. */
  savedAt: string | null;
  /** The optional "skip sign-in" pass: being requested / already given. */
  passArming: boolean;
  passArmed: boolean;
  /** Save the draft at this section AND give the skip-sign-in pass. */
  armPass: (anchorId: string) => Promise<void> | void;
  /** Try to save again (after an error). */
  retrySave: () => void;
}

const ResumeContext = React.createContext<ResumeContextValue | null>(null);

export const ResumeProvider = ResumeContext.Provider;

/** The value, or null outside a provider (the notice then shows nothing rather than promise what nobody saves). */
export function useResume(): ResumeContextValue | null {
  return React.useContext(ResumeContext);
}
