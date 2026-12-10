"use client";

import * as React from "react";
import { Download, Loader2, RefreshCw } from "lucide-react";
import { ResumeAssurance } from "@/components/raise/resume/ResumeAssurance";
import { Button } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { OutcomeGroup, ResolvedExitCard } from "@/components/raise/outcome";

export interface SapIlinkClientChecksProps {
  showSap: boolean;
  showIlink: boolean;
  sapShortcutPresent: "" | "present" | "missing";
  sapLogonEntriesStatus:
    | ""
    | "entries_present"
    | "entries_missing"
    | "dialog_not_opening";
  sapPatchOutcome: "" | "resolved" | "still_missing";
  sapPatchDownloading: boolean;
  sapPatchDownloaded: boolean;
  sapPatchError: string;
  sapRestartOutcome: "" | "resolved" | "still_blocked";
  ilinkShortcutPresent: "" | "present" | "missing";
  onSelectSapShortcut: (val: "present" | "missing") => void;
  onSelectSapLogonStatus: (
    val: "entries_present" | "entries_missing" | "dialog_not_opening"
  ) => void;
  onDownloadSapLifeline: () => void;
  onSelectSapPatchOutcome: (val: "resolved" | "still_missing") => void;
  onSelectSapRestartOutcome: (val: "resolved" | "still_blocked") => void;
  onSelectIlinkShortcut: (val: "present" | "missing") => void;
}

export function SapIlinkClientChecks({
  showSap,
  showIlink,
  sapShortcutPresent,
  sapLogonEntriesStatus,
  sapPatchOutcome,
  sapPatchDownloading,
  sapPatchDownloaded,
  sapPatchError,
  sapRestartOutcome,
  ilinkShortcutPresent,
  onSelectSapShortcut,
  onSelectSapLogonStatus,
  onDownloadSapLifeline,
  onSelectSapPatchOutcome,
  onSelectSapRestartOutcome,
  onSelectIlinkShortcut,
}: SapIlinkClientChecksProps) {
  return (
    <>
      {showSap && (
        <div
          id="raise-anchor-sap-check-1"
          className="space-y-3 rounded-xl border border-sky-500/25 bg-white/70 p-3.5 dark:border-sky-400/20 dark:bg-white/[0.04]"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-gradient-to-r from-sky-500 to-blue-600 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                SAP Check 1
              </span>
              <p className="text-[0.8125rem] font-bold text-ink">
                Is the SAP Logon Pad shortcut present on your Desktop?{" "}
                <span className="text-red-500">*</span>
              </p>
            </div>
            <p className="mt-1 text-[0.75rem] text-ink-soft">
              Sometimes the desktop icon disappears if deleted by mistake or
              removed by antivirus.
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onSelectSapShortcut("present")}
                className={cn(
                  "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                  sapShortcutPresent === "present"
                    ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                    : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                )}
              >
                Yes — Shortcut is on Desktop
              </button>
              <button
                type="button"
                onClick={() => onSelectSapShortcut("missing")}
                className={cn(
                  "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                  sapShortcutPresent === "missing"
                    ? "border-rose-500/55 bg-rose-500/15 text-ink"
                    : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                )}
              >
                No — Shortcut Missing / Vanished
              </button>
            </div>
          </div>

          {sapShortcutPresent === "missing" && (
            <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[0.75rem] text-ink">
              Noted — SAP Logon shortcut is missing on your desktop. C&amp;IT
              will restore it or reinstall SAP GUI.
            </div>
          )}

          {sapShortcutPresent === "present" && (
            <div
              id="raise-anchor-sap-check-2"
              className="border-t border-sky-500/15 pt-3 dark:border-sky-400/15"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                  SAP Check 2
                </span>
                <p className="text-[0.8125rem] font-bold text-ink">
                  On double-clicking the shortcut, does it show{" "}
                  <span className="text-violet-700 dark:text-violet-300">
                    ECC Production
                  </span>{" "}
                  (usually ~4 options)? <span className="text-red-500">*</span>
                </p>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => onSelectSapLogonStatus("entries_present")}
                  className={cn(
                    "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                    sapLogonEntriesStatus === "entries_present"
                      ? "border-primary-500/55 bg-primary-500/15 text-ink"
                      : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                  )}
                >
                  Yes — ECC Production visible, still fails
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSapLogonStatus("entries_missing")}
                  className={cn(
                    "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                    sapLogonEntriesStatus === "entries_missing"
                      ? "border-amber-500/55 bg-amber-500/15 text-ink"
                      : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                  )}
                >
                  No — Options / ECC Production missing
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSapLogonStatus("dialog_not_opening")}
                  className={cn(
                    "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                    sapLogonEntriesStatus === "dialog_not_opening"
                      ? "border-rose-500/55 bg-rose-500/15 text-ink"
                      : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                  )}
                >
                  Dialog box does not open at all
                </button>
              </div>

              {sapLogonEntriesStatus === "entries_missing" && (
                <div
                  id="raise-anchor-sap-check-3-patch"
                  className="mt-3 space-y-3 rounded-xl border-2 border-cyan-500/45 bg-cyan-500/[0.08] p-3.5 dark:border-cyan-400/40 dark:bg-cyan-950/30"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="max-w-xl text-[0.75rem] leading-relaxed text-ink">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                          SAP Check 3
                        </span>
                        <p className="text-[0.8125rem] font-bold text-ink">
                          Download &amp; Run SAPLIFELINE Patch
                        </p>
                      </div>
                      <p className="mt-1 text-ink-soft">
                        Because the SAP Logon list opened empty, download and
                        run the <strong className="text-ink">SAPLIFELINE</strong>{" "}
                        patch program directly here, then re-open SAP Logon Pad
                        and double-click{" "}
                        <strong className="text-ink">ECC Production</strong>.
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={sapPatchDownloading}
                      onClick={onDownloadSapLifeline}
                      className="shrink-0 gap-1.5"
                    >
                      {sapPatchDownloading ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Download className="size-3.5" />
                      )}
                      {sapPatchDownloading
                        ? "Downloading..."
                        : sapPatchDownloaded
                          ? "Download SAPLIFELINE Again"
                          : "Download SAPLIFELINE Patch"}
                    </Button>
                  </div>

                  {sapPatchDownloaded && (
                    <p className="text-[0.75rem] font-semibold text-emerald-700 dark:text-emerald-300">
                      SAPLIFELINE downloaded. Run it on your PC, then test SAP
                      Logon Pad below:
                    </p>
                  )}

                  {sapPatchError && (
                    <p className="rounded-lg border border-amber-500/40 bg-amber-500/12 px-3 py-2 text-[0.75rem] font-medium text-amber-900 dark:text-amber-200">
                      {sapPatchError}
                    </p>
                  )}

                  <OutcomeGroup value={sapPatchOutcome} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onSelectSapPatchOutcome("resolved")}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                        sapPatchOutcome === "resolved"
                          ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      Yes — ECC Production &amp; SAP Login open now!
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSapPatchOutcome("still_missing")}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                        sapPatchOutcome === "still_missing"
                          ? "border-rose-500/55 bg-rose-500/15 text-ink"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      No — Still empty / failing (Proceed to raise)
                    </button>
                  </OutcomeGroup>
                </div>
              )}

              {sapLogonEntriesStatus === "dialog_not_opening" && (
                <div
                  id="raise-anchor-sap-check-3-restart"
                  className="mt-3 space-y-2.5 rounded-xl border-2 border-amber-500/50 bg-amber-500/[0.08] p-3.5 dark:border-amber-400/40 dark:bg-amber-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <RefreshCw className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
                    <div className="text-[0.75rem] leading-relaxed text-ink">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                          SAP Check 3
                        </span>
                        <p className="text-[0.8125rem] font-bold text-ink">
                          Restart Your PC to Clear OS Hang
                        </p>
                      </div>
                      <p className="mt-1 text-ink-soft">
                        On slower Windows PCs, clicking SAP Logon Pad multiple
                        times can hang the SAP process in the background so the
                        dialog stops appearing.{" "}
                        <strong className="text-ink">
                          Please restart your Windows PC once
                        </strong>
                        , double-click SAP Logon Pad once, and check if{" "}
                        <strong className="text-ink">ECC Production</strong>{" "}
                        opens SAP Login.
                      </p>
                    </div>
                  </div>

                  <ResumeAssurance
                    reason="restart-pc"
                    anchorId="raise-anchor-sap-check-3-restart"
                  />

                  <OutcomeGroup value={sapRestartOutcome} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onSelectSapRestartOutcome("resolved")}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                        sapRestartOutcome === "resolved"
                          ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      Yes — Dialog, ECC Production &amp; SAP Login open!
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSelectSapRestartOutcome("still_blocked")
                      }
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                        sapRestartOutcome === "still_blocked"
                          ? "border-rose-500/55 bg-rose-500/15 text-ink"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      Still does not open after PC restart
                    </button>
                  </OutcomeGroup>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showIlink && (
        <div
          id="raise-anchor-ilink-check"
          className="space-y-2.5 rounded-xl border border-sky-500/25 bg-white/70 p-3.5 dark:border-sky-400/20 dark:bg-white/[0.04]"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                iLink Check
              </span>
              <p className="text-[0.8125rem] font-bold text-ink">
                Is the iLink shortcut present on your Desktop?{" "}
                <span className="text-red-500">*</span>
              </p>
            </div>
            <p className="mt-1 text-[0.75rem] text-ink-soft">
              Check if the desktop icon was deleted by mistake or removed by
              antivirus.
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onSelectIlinkShortcut("present")}
                className={cn(
                  "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                  ilinkShortcutPresent === "present"
                    ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                    : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                )}
              >
                Yes — Shortcut is on Desktop
              </button>
              <button
                type="button"
                onClick={() => onSelectIlinkShortcut("missing")}
                className={cn(
                  "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                  ilinkShortcutPresent === "missing"
                    ? "border-rose-500/55 bg-rose-500/15 text-ink"
                    : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                )}
              >
                No — Shortcut Missing / Vanished
              </button>
            </div>
          </div>
          {ilinkShortcutPresent === "present" && (
            <p className="text-[0.75rem] text-ink-soft">
              Tip: Close any frozen iLink window and open it again (or sign out
              and back in to Windows) before proceeding.
            </p>
          )}
          {ilinkShortcutPresent === "missing" && (
            <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[0.75rem] text-ink">
              Noted — iLink shortcut is missing on your desktop. C&amp;IT will
              restore it for you.
            </div>
          )}
        </div>
      )}
    </>
  );
}
