"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Badge, Input } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { STEP_NOTE_INDENT, StepTitle } from "@/components/raise/shared/StepTitle";
import type {
  SapMultiAction,
  SapMultiLockStatus,
  SapUserMode,
} from "@/components/raise/types";

export interface SapPasswordTriageSectionProps {
  userName?: string | null;
  userSailPNo?: string | null;
  sapUserMode: SapUserMode;
  sapMultiUserId: string;
  isCheckingSapId: boolean;
  sapIdBlockedByDirectory: boolean;
  sapIdVerifiedSafe: boolean;
  sapMultiLockStatus: SapMultiLockStatus;
  sapMultiAction: SapMultiAction;
  sapSingleConfirmed: boolean;
  errors: Record<string, string>;
  onSelectMode: (mode: "single" | "multi") => void;
  onMultiUserIdChange: (value: string) => void;
  onMultiUserIdBlur: (value: string) => void;
  onSelectLockStatus: (status: "locked" | "not_locked") => void;
  onSelectMultiAction: (action: "unlock_only" | "reset_and_unlock") => void;
  onToggleSingleConfirmed: (checked: boolean) => void;
}

export function SapPasswordTriageSection({
  userName,
  userSailPNo,
  sapUserMode,
  sapMultiUserId,
  isCheckingSapId,
  sapIdBlockedByDirectory,
  sapIdVerifiedSafe,
  sapMultiLockStatus,
  sapMultiAction,
  sapSingleConfirmed,
  errors,
  onSelectMode,
  onMultiUserIdChange,
  onMultiUserIdBlur,
  onSelectLockStatus,
  onSelectMultiAction,
  onToggleSingleConfirmed,
}: SapPasswordTriageSectionProps) {
  void sapIdBlockedByDirectory;

  return (
    <div className="space-y-3.5">
      <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[0.875rem] font-semibold text-ink">
              SAP User Account Type
            </p>
            <p className="text-[0.75rem] text-ink-soft">
              Specify whether your SAP login uses your SAIL Personal Number or
              a shared departmental Multi-User ID.
            </p>
          </div>
          <Badge
            tone={
              sapUserMode === "multi"
                ? "warning"
                : sapUserMode === "single"
                  ? "info"
                  : "warning"
            }
          >
            {sapUserMode === "multi"
              ? "Multi-User ID Required"
              : sapUserMode === "single"
                ? "Confirmation Required"
                : "Selection Required"}
          </Badge>
        </div>

        <div
          role="radiogroup"
          aria-label="SAP User Account Type"
          className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <label
            className={cn(
              "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
              sapUserMode === "single"
                ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/30 dark:border-sky-400/60 dark:bg-sky-400/15"
                : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
            )}
          >
            <input
              type="radio"
              name="sapUserMode"
              value="single"
              checked={sapUserMode === "single"}
              onChange={() => onSelectMode("single")}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                sapUserMode === "single"
                  ? "border-primary-600 dark:border-sky-400"
                  : "border-ink-soft/45"
              )}
            >
              {sapUserMode === "single" && (
                <span className="size-2 rounded-full bg-primary-600 dark:bg-sky-400" />
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-[0.875rem] font-bold text-ink">
                Single User (ID - SAIL P/No)
              </span>
              <span className="block text-[0.75rem] leading-snug text-ink-soft">
                {userSailPNo
                  ? `Personal SAP account using your SAIL Personal No. (${userSailPNo})`
                  : "Personal SAP account using your SAIL Personal Number"}
              </span>
            </span>
          </label>

          <label
            className={cn(
              "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
              sapUserMode === "multi"
                ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/30 dark:border-sky-400/60 dark:bg-sky-400/15"
                : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
            )}
          >
            <input
              type="radio"
              name="sapUserMode"
              value="multi"
              checked={sapUserMode === "multi"}
              onChange={() => onSelectMode("multi")}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                sapUserMode === "multi"
                  ? "border-primary-600 dark:border-sky-400"
                  : "border-ink-soft/45"
              )}
            >
              {sapUserMode === "multi" && (
                <span className="size-2 rounded-full bg-primary-600 dark:bg-sky-400" />
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-[0.875rem] font-bold text-ink">
                Multi User (ID - Shared ID)
              </span>
              <span className="block text-[0.75rem] leading-snug text-ink-soft">
                Common SAP ID &amp; password shared within a department
              </span>
            </span>
          </label>
        </div>

        {errors.sapUserMode && (
          <p className="mt-2 text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
            {errors.sapUserMode}
          </p>
        )}

        {sapUserMode === "multi" && (
          <div className="mt-3 space-y-4">
            <Input
              label="Multi-User SAP ID"
              name="sapMultiUserId"
              required
              maxLength={32}
              placeholder="Enter shared departmental SAP login ID (not a SAIL P/No)"
              value={sapMultiUserId}
              onChange={(e) => onMultiUserIdChange(e.target.value)}
              onBlur={(e) => onMultiUserIdBlur(e.target.value)}
              error={errors.sapMultiUserId}
              helperText={
                sapIdVerifiedSafe
                  ? "Verified: does not match any SAIL Personal Number."
                  : "Must be a shared departmental SAP ID, never an individual SAIL Personal Number."
              }
              icon={<UserRound className="size-4" />}
              endAdornment={
                isCheckingSapId ? (
                  <Loader2 className="size-4 animate-spin text-primary-500" />
                ) : sapIdVerifiedSafe ? (
                  <CheckCircle2 className="size-4 text-emerald-500" />
                ) : null
              }
            />

            {/* Multi-User Rule 1: SAP Lock Status */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 dark:border-amber-400/25 dark:bg-amber-950/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <StepTitle number={1}>
                    Is this SAP ID currently showing{" "}
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      Locked (in red)
                    </span>
                    ? <span className="text-red-500">*</span>
                  </StepTitle>
                  <p className={`mt-0.5 ${STEP_NOTE_INDENT} text-[0.75rem] leading-relaxed text-ink-soft`}>
                    Check the status bar at the bottom of the SAP login screen.
                    Until the ID gets locked (red status message), the
                    administrator cannot take action from their end.
                  </p>
                </div>
                <Badge
                  tone={
                    sapMultiLockStatus === "locked"
                      ? "success"
                      : sapMultiLockStatus === "not_locked"
                        ? "danger"
                        : "warning"
                  }
                >
                  {sapMultiLockStatus === "locked"
                    ? "Locked Confirmed"
                    : sapMultiLockStatus === "not_locked"
                      ? "Lock Required First"
                      : "Required"}
                </Badge>
              </div>

              <div
                role="radiogroup"
                aria-label="SAP Multi-User Lock Status"
                className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                <label
                  className={cn(
                    "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                    sapMultiLockStatus === "locked"
                      ? "border-emerald-500/55 bg-emerald-500/12 text-ink ring-1 ring-emerald-500/30 dark:border-emerald-400/55 dark:bg-emerald-500/15"
                      : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                  )}
                >
                  <input
                    type="radio"
                    name="sapMultiLockStatus"
                    value="locked"
                    checked={sapMultiLockStatus === "locked"}
                    onChange={() => onSelectLockStatus("locked")}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                      sapMultiLockStatus === "locked"
                        ? "border-emerald-600 dark:border-emerald-400"
                        : "border-ink-soft/45"
                    )}
                  >
                    {sapMultiLockStatus === "locked" && (
                      <span className="size-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.875rem] font-bold text-ink">
                      Yes, Showing Locked in Red
                    </span>
                    <span className="block text-[0.75rem] leading-snug text-ink-soft">
                      Bottom status bar on SAP login displays locked in red
                    </span>
                  </span>
                </label>

                <label
                  className={cn(
                    "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                    sapMultiLockStatus === "not_locked"
                      ? "border-rose-500/55 bg-rose-500/12 text-ink ring-1 ring-rose-500/30 dark:border-rose-400/55 dark:bg-rose-500/15"
                      : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                  )}
                >
                  <input
                    type="radio"
                    name="sapMultiLockStatus"
                    value="not_locked"
                    checked={sapMultiLockStatus === "not_locked"}
                    onChange={() => onSelectLockStatus("not_locked")}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                      sapMultiLockStatus === "not_locked"
                        ? "border-rose-600 dark:border-rose-400"
                        : "border-ink-soft/45"
                    )}
                  >
                    {sapMultiLockStatus === "not_locked" && (
                      <span className="size-2 rounded-full bg-rose-600 dark:bg-rose-400" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.875rem] font-bold text-ink">
                      No, Not Locked Yet
                    </span>
                    <span className="block text-[0.75rem] leading-snug text-ink-soft">
                      Red locked message is not displayed on SAP screen
                    </span>
                  </span>
                </label>
              </div>

              {sapMultiLockStatus === "not_locked" && (
                <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-3 text-[0.8125rem] leading-relaxed text-rose-900 dark:border-rose-400/35 dark:bg-rose-950/45 dark:text-rose-200">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <div>
                    <p className="font-bold">
                      Explicit Lock Needed Before Proceeding
                    </p>
                    <p className="mt-0.5">
                      If the ID is not locked yet, the admin cannot unlock or
                      reset it from their end. Please attempt to log in to SAP
                      with a wrong password a few more times until the status
                      bar at the bottom shows <strong>Locked</strong> in red
                      color, then select{" "}
                      <strong>Yes, Showing Locked in Red</strong> above.
                    </p>
                  </div>
                </div>
              )}

              {errors.sapMultiLockStatus && (
                <p className="mt-2 text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                  {errors.sapMultiLockStatus}
                </p>
              )}
            </div>

            {/* Multi-User Rule 2: Action When Locked */}
            {sapMultiLockStatus === "locked" && (
              <div className="rounded-2xl border border-sky-500/30 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <StepTitle number={2}>
                      Choose Requested Admin Action{" "}
                      <span className="text-red-500">*</span>
                    </StepTitle>
                    <p className={`mt-0.5 ${STEP_NOTE_INDENT} text-[0.75rem] leading-relaxed text-ink-soft`}>
                      Once the ID is locked, the admin can perform one of the
                      following two actions from their end:
                    </p>
                  </div>
                  <Badge tone={sapMultiAction ? "success" : "warning"}>
                    {sapMultiAction ? "Action Selected" : "Selection Required"}
                  </Badge>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Requested SAP Multi-User Action"
                  className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  <label
                    className={cn(
                      "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                      sapMultiAction === "unlock_only"
                        ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/30 dark:border-sky-400/60 dark:bg-sky-400/15"
                        : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    <input
                      type="radio"
                      name="sapMultiAction"
                      value="unlock_only"
                      checked={sapMultiAction === "unlock_only"}
                      onChange={() => onSelectMultiAction("unlock_only")}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                        sapMultiAction === "unlock_only"
                          ? "border-primary-600 dark:border-sky-400"
                          : "border-ink-soft/45"
                      )}
                    >
                      {sapMultiAction === "unlock_only" && (
                        <span className="size-2 rounded-full bg-primary-600 dark:bg-sky-400" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.875rem] font-bold text-ink">
                        Just Unlock the ID
                      </span>
                      <span className="block text-[0.75rem] leading-snug text-ink-soft">
                        I will continue using the existing password once
                        unlocked
                      </span>
                    </span>
                  </label>

                  <label
                    className={cn(
                      "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                      sapMultiAction === "reset_and_unlock"
                        ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/30 dark:border-sky-400/60 dark:bg-sky-400/15"
                        : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    <input
                      type="radio"
                      name="sapMultiAction"
                      value="reset_and_unlock"
                      checked={sapMultiAction === "reset_and_unlock"}
                      onChange={() => onSelectMultiAction("reset_and_unlock")}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                        sapMultiAction === "reset_and_unlock"
                          ? "border-primary-600 dark:border-sky-400"
                          : "border-ink-soft/45"
                      )}
                    >
                      {sapMultiAction === "reset_and_unlock" && (
                        <span className="size-2 rounded-full bg-primary-600 dark:bg-sky-400" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.875rem] font-bold text-ink">
                        Reset Password &amp; Unlock ID
                      </span>
                      <span className="block text-[0.75rem] leading-snug text-ink-soft">
                        Not sure about the current password — reset it first and
                        then unlock
                      </span>
                    </span>
                  </label>
                </div>

                {errors.sapMultiAction && (
                  <p className="mt-2 text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                    {errors.sapMultiAction}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {sapUserMode === "single" && (
        <div className="space-y-3 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-4 dark:border-sky-400/30 dark:bg-sky-950/45">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-sky-600 dark:text-sky-300" />
            <div className="text-[0.875rem] leading-relaxed text-ink">
              <p className="font-bold">Security Policy</p>
              <p className="mt-0.5 text-ink/90">
                For security, Single User SAP password resets can only be
                processed for the person raising the incident ({userName}).
              </p>
            </div>
          </div>

          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition",
              sapSingleConfirmed
                ? "border-emerald-500/45 bg-emerald-500/10 text-ink dark:border-emerald-400/45 dark:bg-emerald-500/12"
                : errors.sapSingleConfirmed
                  ? "border-red-500/50 bg-red-500/8 text-ink"
                  : "border-line bg-white/70 text-ink/90 hover:border-primary-500/40 dark:bg-white/[0.04]"
            )}
          >
            <input
              type="checkbox"
              name="sapSingleConfirmed"
              checked={sapSingleConfirmed}
              onChange={(e) => onToggleSingleConfirmed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-sky-500"
            />
            <span className="text-[0.8125rem] font-semibold leading-snug">
              I confirm that this Single User SAP password reset request is for
              my own account ({userName}
              {userSailPNo ? ` · SAIL P/No ${userSailPNo}` : ""}).
            </span>
          </label>

          {errors.sapSingleConfirmed && (
            <p className="text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
              {errors.sapSingleConfirmed}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
