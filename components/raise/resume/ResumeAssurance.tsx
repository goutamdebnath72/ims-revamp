"use client";

// components/raise/resume/ResumeAssurance.tsx
//
// The loud, simple "Your work is saved" notice. Put it WHEREVER the person is told to leave this page (restart the PC, close the browser, use another browser, sign out):
//   <ResumeAssurance reason="restart-pc" anchorId="raise-anchor-xyz" />
// It tells the truth: it says "saved" only when the server really has the draft, "saving" while it is on its way and "NOT saved" (with a retry) when it failed.
// The words live in lib/resumeCopy.ts; the save state comes from ResumeContext. Needs no props from the troubleshooters around it.

import * as React from "react";
import { AlertTriangle, CheckCircle2, Power, ShieldCheck } from "lucide-react";
import { cn } from "dsp-shared/cn";
import {
  LEAVE_COPY,
  RETRY_SAVE_LABEL,
  SAVE_ERROR_HINT,
  SAVE_HEADLINE,
  SKIP_SIGN_IN_COPY,
  headlineState,
  type LeaveReason,
} from "@/lib/resumeCopy";
import { useResume } from "./ResumeContext";
import { Spinner } from "dsp-shared/Spinner";

export interface ResumeAssuranceProps {
  reason: LeaveReason;
  /** The section to bring the person back to (an element id). Used when the skip-sign-in pass is given; the top of the form if left out. */
  anchorId?: string;
  /** Smaller, for a place inside a list. It is still the same colours and the same words. */
  compact?: boolean;
  className?: string;
}

const TONE = {
  saved: "from-emerald-700 to-teal-700 ring-emerald-300/70",
  saving: "from-sky-700 to-blue-700 ring-sky-300/70",
  error: "from-rose-700 to-red-700 ring-rose-300/70",
} as const;

export function ResumeAssurance({ reason, anchorId = "raise-anchor-card-1", compact = false, className }: ResumeAssuranceProps) {
  const resume = useResume();
  if (!resume) return null;

  const copy = LEAVE_COPY[reason];
  const look = headlineState(resume.saveState);
  const Icon = look === "saved" ? ShieldCheck : AlertTriangle; // (while it is saving, the shared turning arc is drawn instead)
  const savedTime =
    look === "saved" && resume.savedAt
      ? new Date(resume.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "relative overflow-hidden rounded-2xl bg-linear-to-r text-white shadow-lg ring-2",
        TONE[look],
        compact ? "p-3" : "p-4",
        className
      )}
    >
      <div className={cn("flex items-start", compact ? "gap-2.5" : "gap-3.5")}>
        <span
          aria-hidden
          className={cn(
            "grid shrink-0 place-items-center rounded-full bg-white/20 ring-2 ring-white/60",
            compact ? "size-9" : "size-12",
            look === "saved" && "motion-safe:animate-pulse"
          )}
        >
          {look === "saving" ? <Spinner className={compact ? "size-5" : "size-6"} /> : <Icon className={compact ? "size-5" : "size-6"} />}
        </span>

        <div className="min-w-0 flex-1">
          <p className={cn("font-extrabold leading-snug", compact ? "text-[0.9375rem]" : "text-[1.1875rem]")}>
            {SAVE_HEADLINE[look]}
          </p>

          {look === "error" ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={resume.retrySave}
                className="press cursor-pointer rounded-lg bg-white px-3 py-1.5 text-[0.8125rem] font-bold text-rose-800 shadow-sm"
              >
                {RETRY_SAVE_LABEL}
              </button>
              <span className="text-[0.8125rem] font-semibold text-white/95">{SAVE_ERROR_HINT[resume.saveFailure ?? "network"]}</span>
            </div>
          ) : (
            <>
              <p className={cn("mt-1 font-bold leading-snug", compact ? "text-[0.8125rem]" : "text-[0.9375rem]")}>
                {copy.leaveLine}
              </p>
              <p className={cn("mt-1 leading-snug text-white/95", compact ? "text-[0.75rem]" : "text-[0.8125rem]")}>
                {copy.comeBack}
              </p>
              {savedTime && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wide">
                  <CheckCircle2 className="size-3.5" />
                  Saved at {savedTime}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {copy.canSkipSignIn && look !== "error" && (
        <div className="mt-3 rounded-xl bg-black/20 px-3 py-2.5">
          {resume.passArmed ? (
            <p className="text-[0.75rem] font-semibold leading-snug text-white">{SKIP_SIGN_IN_COPY.armed}</p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1 space-y-1 text-[0.75rem] leading-snug text-white/95">
                <p>{SKIP_SIGN_IN_COPY.warning}</p>
                <p className="font-bold text-white">{SKIP_SIGN_IN_COPY.keepSignedIn}</p>
              </div>
              <button
                type="button"
                disabled={resume.passArming || look !== "saved"}
                onClick={() => void resume.armPass(anchorId)}
                className="press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[0.75rem] font-bold text-slate-900 shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resume.passArming ? <Spinner className="size-3.5" /> : <Power className="size-3.5" />}
                {resume.passArming ? SKIP_SIGN_IN_COPY.buttonWorking : SKIP_SIGN_IN_COPY.button}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
