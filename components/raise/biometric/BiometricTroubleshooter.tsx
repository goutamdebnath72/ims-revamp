"use client";

import * as React from "react";
import { signOut } from "next-auth/react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Check,
  Fingerprint,
  Clock,
  Info,
  KeyRound,
  LogOut,
  MessageSquareWarning,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { Badge, Button, Input, KeyCap, Textarea, WindowsKey, TicketNoInput } from "@/components/ui";
import { isTicketNo } from "dsp-shared/ticketNo";
import {
  WindowsProxyGuideModal,
  type ProxyGuideTab,
} from "@/components/raise/connectivity/WindowsProxyGuideModal";
import { OtpSpamGuideModal } from "@/components/raise/biometric/OtpSpamGuideModal";
import { ResumeAssurance } from "@/components/raise/resume/ResumeAssurance";
import { ResumeHint } from "@/components/raise/resume/ResumeHint";
import { DownloadButton } from "@/components/raise/DownloadButton";
import {
  ChromeHistoryGuideModal,
  ChromeUninstallGuideModal,
} from "@/components/raise/guide";
import type {
  BiometricDraftSnapshot,
  ConnectivityTriageState,
} from "@/components/raise/types";
import { clearServerRestartPass, clearTabSession } from "@/lib/tabSession";
import { cn } from "dsp-shared/cn";
import { copyText } from "@/lib/clipboard";
import { OutcomeGroup, ResolvedExitCard } from "@/components/raise/outcome";
import { AbsentBranch, MachineBranch } from "@/components/raise/biometric/BamsAttendanceChecks";
import { absentLog, machineLog, type BamsStepAnswer, type MachineProblem } from "@/lib/bams-attendance";

const PROXY_EXCEPTIONS_VALUE = "10.*;128.*;www.dsp.com;*.saildsp.co.*";

const PROXY_TRIGGER_CLASS =
  "inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[0.75rem] font-extrabold text-white shadow-[0_2px_10px_-2px_rgb(245_158_11/0.65)] ring-1 ring-amber-300/60 transition hover:from-amber-600 hover:to-orange-600 dark:from-amber-400 dark:to-orange-500 dark:text-slate-950";

export interface BiometricTroubleshooterProps {
  currentUserName?: string | null;
  currentUserTicketNo?: string;
  onResetForm: () => void;
  onStateChange: (state: ConnectivityTriageState) => void;
  initialDraft?: BiometricDraftSnapshot | null;
  draftVersion?: number;
  onDraftChange?: (
    snapshot: BiometricDraftSnapshot,
    lastAnchor: string
  ) => void;
}

// Heading of one choice inside a list of alternatives: a soft coloured "Option n" tag plus a semibold title (visible, but lighter than the extra-bold step badges).
function OptionHeading({
  n,
  tone,
  children,
}: {
  n: number;
  tone: "sky" | "violet";
  children: React.ReactNode;
}) {
  return (
    <p className="flex flex-wrap items-center gap-2">
      <span
        className={cn(
          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold ring-1",
          tone === "sky"
            ? "bg-sky-500/15 text-sky-800 ring-sky-500/40 dark:bg-sky-400/15 dark:text-sky-200 dark:ring-sky-400/40"
            : "bg-violet-500/15 text-violet-800 ring-violet-500/40 dark:bg-violet-400/15 dark:text-violet-200 dark:ring-violet-400/40"
        )}
      >
        Option {n}
      </span>
      <span className="text-[0.8125rem] font-semibold text-ink">{children}</span>
    </p>
  );
}

function CopyExceptionsChip() {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    if (await copyText(PROXY_EXCEPTIONS_VALUE)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        "press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[0.75rem] font-bold transition",
        copied
          ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
          : "border-line bg-field text-ink hover:border-primary-500/45"
      )}
    >
      <code className="font-mono">{PROXY_EXCEPTIONS_VALUE}</code>
      {copied ? (
        <Check className="size-3.5 text-emerald-600 dark:text-emerald-300" />
      ) : (
        <Copy className="size-3.5 text-ink-soft" />
      )}
    </button>
  );
}

/** Step 1's choices, in two groups: reaching the portal, then the attendance itself (lib/bams-attendance.ts). */
const SYMPTOM_GROUPS: ReadonlyArray<{
  caption: string;
  items: ReadonlyArray<{ kind: Exclude<BiometricDraftSnapshot["issueKind"], "">; title: string; note: string }>;
}> = [
  {
    caption: "Reaching the portal",
    items: [
      { kind: "portal_not_opening", title: "Portal Login Page Not Appearing", note: "Blank / error page when clicking Biometric link" },
      { kind: "login_fails", title: "Login Fails With Correct Password", note: "Page opens, but rejects valid IMS / ESS login" },
      { kind: "otp_not_received", title: "OTP SMS Not Received on Mobile", note: "Password accepted, but no OTP arrives on phone" },
    ],
  },
  {
    caption: "Attendance record",
    items: [
      { kind: "attendance_wrong", title: "Portal Shows Absent, But I Was Present", note: "Attendance displayed wrongly for a day" },
      { kind: "machine_problem", title: "Face-Reading Machine Problem", note: "Time mismatch, or punch not shown in the portal" },
    ],
  },
];

export function BiometricTroubleshooter({
  currentUserName,
  currentUserTicketNo,
  onResetForm,
  onStateChange,
  initialDraft,
  draftVersion = 0,
  onDraftChange,
}: BiometricTroubleshooterProps) {
  const [mode, setMode] = React.useState<"guided" | "skip_visit">("guided");
  const [skipConfirmed, setSkipConfirmed] = React.useState(false);
  const [skipNote, setSkipNote] = React.useState("");

  const [proxyModalOpen, setProxyModalOpen] = React.useState(false);
  const [proxyModalTab, setProxyModalTab] =
    React.useState<ProxyGuideTab>("windows");
  const [otpModalOpen, setOtpModalOpen] = React.useState(false);
  const [uninstallGuideOpen, setUninstallGuideOpen] = React.useState(false);
  const [historyGuideOpen, setHistoryGuideOpen] = React.useState(false);

  // Branch selection
  const [issueKind, setIssueKind] = React.useState<BiometricDraftSnapshot["issueKind"]>("");

  // Branch 1: Portal Not Appearing
  const [winVersion, setWinVersion] = React.useState<
    "" | "win10_11" | "win8" | "win7"
  >("");
  const [portalOutcome, setPortalOutcome] = React.useState<
    "" | "resolved" | "still_blocked"
  >("");
  // The last resort (another browser / a fresh Chrome) is shown only when the proxy + history steps did not help.
  const [lastResortOutcome, setLastResortOutcome] = React.useState<
    "" | "resolved" | "still_blocked"
  >("");

  // Branch 2: Login Fails with Valid Credentials
  const [accountContext, setAccountContext] = React.useState<
    "" | "own_account" | "colleague_account"
  >("");
  const [colleagueTargetTicket, setColleagueTargetTicket] = React.useState("");
  const [resetAdviceAck, setResetAdviceAck] = React.useState(false);

  // Branch 3: OTP Not Received
  const [otpStep1, setOtpStep1] = React.useState<
    "" | "resolved" | "still_missing"
  >("");
  const [otpStep2, setOtpStep2] = React.useState<
    "" | "resolved" | "still_missing"
  >("");

  // Branch 4: the portal shows Absent although the person was present. Branch 5: the face-reading machine (lib/bams-attendance.ts)
  const [attendanceHod, setAttendanceHod] = React.useState<BamsStepAnswer>("");
  const [machineProblem, setMachineProblem] = React.useState<MachineProblem>("");
  const [machineVendor, setMachineVendor] = React.useState<BamsStepAnswer>("");

  const handleSelectIssueKind = (
    next: Exclude<BiometricDraftSnapshot["issueKind"], "">
  ) => {
    setIssueKind(next);
    setWinVersion("");
    setPortalOutcome("");
    setLastResortOutcome("");
    setAccountContext("");
    setColleagueTargetTicket("");
    setResetAdviceAck(false);
    setOtpStep1("");
    setOtpStep2("");
    setAttendanceHod("");
    setMachineProblem("");
    setMachineVendor("");
  };

  const handleLogoutForColleague = async () => {
    clearTabSession();
    await clearServerRestartPass();
    await signOut({ redirect: false });
    window.location.assign("/login");
  };

  // The order is the same for every Windows version: proxy exceptions, then a clean history, then check. Only a failed check leads to the last resort.
  const showProxyAndHistorySteps =
    issueKind === "portal_not_opening" && winVersion !== "";
  const showLastResort =
    showProxyAndHistorySteps && portalOutcome === "still_blocked";
  // Google no longer offers Chrome for Windows 7 / 8 on its website, so for them the only source is the IMS download button.
  const oldWindows = winVersion === "win7" || winVersion === "win8";

  const isValidColleagueTicket = isTicketNo(colleagueTargetTicket);
  const colleagueTicketIsSelf =
    Boolean(currentUserTicketNo) &&
    colleagueTargetTicket.trim() === currentUserTicketNo;

  const isResolvedByUser =
    mode === "guided" &&
    (portalOutcome === "resolved" ||
      lastResortOutcome === "resolved" ||
      otpStep1 === "resolved" ||
      otpStep2 === "resolved" ||
      attendanceHod === "resolved" ||
      machineVendor === "resolved");

  // Emit structured readiness + sequential Admin log
  const lastEmittedRef = React.useRef<string>("");
  React.useEffect(() => {
    let nextState: ConnectivityTriageState = {
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    };

    if (mode === "skip_visit") {
      nextState = {
        isReadyToProceed: skipConfirmed,
        resolvedByUser: false,
        summaryLines: skipConfirmed
          ? [
              "=== Guided Biometric Self-Check ===",
              "Selection: Request Support Directly (user declined / unable to complete self-checks).",
              ...(skipNote.trim()
                ? [`Requestor Note: ${skipNote.trim()}`]
                : []),
            ]
          : [],
      };
    } else if (isResolvedByUser) {
      nextState = {
        isReadyToProceed: false,
        resolvedByUser: true,
        summaryLines: [],
      };
    } else if (
      issueKind === "portal_not_opening" &&
      portalOutcome === "still_blocked" &&
      lastResortOutcome === "still_blocked"
    ) {
      const osLabel =
        winVersion === "win7"
          ? "Windows 7"
          : winVersion === "win8"
            ? "Windows 8 / 8.1"
            : "Windows 10 / 11";
      nextState = {
        isReadyToProceed: true,
        resolvedByUser: false,
        summaryLines: [
          "=== Guided Biometric Self-Check (Sequential Log) ===",
          "1. Symptom Selected: Biometric portal login page does not appear (DSP Intranet confirmed working via IMS login).",
          `2. Operating System Checked: ${osLabel}`,
          "3. Windows Proxy & Exceptions Checked: Replaced Exceptions with 10.*;128.*;www.dsp.com;*.saildsp.co.* and saved OK sequentially.",
          "4. Browser History Cleared: Deleted All-time history/cookies/cache (Ctrl+H -> Delete browsing data -> All time), restarted Chrome completely, opened via www.dsp.com -> Biometric.",
          "5. Result After Steps 3-4: Biometric login page still does not open.",
          "6. Last Resort Tried: Another browser (Edge / Firefox) and/or uninstalled Google Chrome and installed it fresh (from the Internet or the IMS download button).",
          "7. Final Confirmation: Biometric login page still does not open — forward for C&IT / Biometric support.",
        ],
      };
    } else if (issueKind === "login_fails" && resetAdviceAck) {
      if (accountContext === "own_account") {
        nextState = {
          isReadyToProceed: true,
          resolvedByUser: false,
          summaryLines: [
            "=== Guided Biometric Self-Check (Sequential Log) ===",
            "1. Symptom Selected: Biometric login page opens, but login fails with valid IMS/ESS credentials.",
            `2. Account Used to Raise Ticket: Own IMS account (${currentUserName ?? "User"} #${currentUserTicketNo ?? ""}) — acknowledged ESS reset lockout warning.`,
            "3. Post-Reset Advice Shown: Log in to ESS first with admin default password -> change immediately (not matching last 5 passwords) -> wait at least 30 minutes before Biometric login.",
          ],
        };
      } else if (
        accountContext === "colleague_account" &&
        isValidColleagueTicket &&
        !colleagueTicketIsSelf
      ) {
        nextState = {
          isReadyToProceed: true,
          resolvedByUser: false,
          summaryLines: [
            "=== Guided Biometric Self-Check (Sequential Log) ===",
            "1. Symptom Selected: Biometric login page opens, but login fails with valid IMS/ESS credentials.",
            `2. Account Used to Raise Ticket: Colleague/Admin account (${currentUserName ?? "Colleague"} #${currentUserTicketNo ?? ""}) on behalf of Ticket No. ${colleagueTargetTicket.trim()} (needs ESS default password reset).`,
            "3. Post-Reset Advice Confirmed: Affected user must sign in to ESS first with default password -> change immediately (not matching last 5) -> wait >= 30 minutes before Biometric login.",
          ],
        };
      }
    } else if (issueKind === "attendance_wrong" && attendanceHod === "still") {
      nextState = {
        isReadyToProceed: true,
        resolvedByUser: false,
        summaryLines: absentLog(),
      };
    } else if (
      issueKind === "machine_problem" &&
      machineProblem !== "" &&
      machineVendor === "still"
    ) {
      nextState = {
        isReadyToProceed: true,
        resolvedByUser: false,
        summaryLines: machineLog(machineProblem),
      };
    } else if (
      issueKind === "otp_not_received" &&
      otpStep1 === "still_missing" &&
      otpStep2 === "still_missing"
    ) {
      nextState = {
        isReadyToProceed: true,
        resolvedByUser: false,
        summaryLines: [
          "=== Guided Biometric Self-Check (Sequential Log) ===",
          "1. Symptom Selected: Biometric login succeeds, but OTP SMS is not received on registered mobile.",
          "2. Mobile Restart & SMS Inbox Cleanup: Restarted mobile phone and cleared old SMS threads — OTP still missing.",
          "3. Google Messages Spam & Blocked Check: Checked Profile Icon -> Spam and blocked folder — OTP message not found there either.",
          "4. Final Confirmation: Proceed for C&IT / Biometric OTP verification.",
        ],
      };
    }

    const serialized = JSON.stringify(nextState);
    if (serialized !== lastEmittedRef.current) {
      lastEmittedRef.current = serialized;
      onStateChange(nextState);
    }
  }, [
    accountContext,
    attendanceHod,
    colleagueTargetTicket,
    colleagueTicketIsSelf,
    currentUserName,
    currentUserTicketNo,
    isResolvedByUser,
    isValidColleagueTicket,
    issueKind,
    mode,
    onStateChange,
    otpStep1,
    otpStep2,
    lastResortOutcome,
    machineProblem,
    machineVendor,
    portalOutcome,
    resetAdviceAck,
    skipConfirmed,
    skipNote,
    winVersion,
  ]);

  const appliedDraftVersionRef = React.useRef<number>(0);
  const lastSnapshotJsonRef = React.useRef<string>("");

  React.useEffect(() => {
    if (!initialDraft || draftVersion <= 0) return;
    if (appliedDraftVersionRef.current === draftVersion) return;
    appliedDraftVersionRef.current = draftVersion;

    const restored: BiometricDraftSnapshot = {
      mode: initialDraft.mode ?? "guided",
      skipConfirmed: Boolean(initialDraft.skipConfirmed),
      skipNote: initialDraft.skipNote ?? "",
      issueKind: initialDraft.issueKind ?? "",
      winVersion: initialDraft.winVersion ?? "",
      portalOutcome: initialDraft.portalOutcome ?? "",
      lastResortOutcome: initialDraft.lastResortOutcome ?? "",
      accountContext: initialDraft.accountContext ?? "",
      colleagueTargetTicket: initialDraft.colleagueTargetTicket ?? "",
      resetAdviceAck: Boolean(initialDraft.resetAdviceAck),
      otpStep1: initialDraft.otpStep1 ?? "",
      otpStep2: initialDraft.otpStep2 ?? "",
      attendanceHod: initialDraft.attendanceHod ?? "",
      machineProblem: initialDraft.machineProblem ?? "",
      machineVendor: initialDraft.machineVendor ?? "",
    };

    lastSnapshotJsonRef.current = JSON.stringify(restored);
    setMode(restored.mode);
    setSkipConfirmed(restored.skipConfirmed);
    setSkipNote(restored.skipNote);
    setIssueKind(restored.issueKind);
    setWinVersion(restored.winVersion);
    setPortalOutcome(restored.portalOutcome);
    setLastResortOutcome(restored.lastResortOutcome ?? "");
    setAccountContext(restored.accountContext);
    setColleagueTargetTicket(restored.colleagueTargetTicket);
    setResetAdviceAck(restored.resetAdviceAck);
    setOtpStep1(restored.otpStep1);
    setOtpStep2(restored.otpStep2);
    setAttendanceHod(restored.attendanceHod ?? "");
    setMachineProblem(restored.machineProblem ?? "");
    setMachineVendor(restored.machineVendor ?? "");
  }, [initialDraft, draftVersion]);

  const activeAnchor = React.useMemo(() => {
    if (issueKind === "portal_not_opening") {
      if (showLastResort) return "raise-anchor-bio-last-resort";
      if (showProxyAndHistorySteps) return "raise-anchor-bio-proxy-cache";
      return "raise-anchor-bio-os-version";
    }
    if (issueKind === "login_fails") return "raise-anchor-bio-login-context";
    if (issueKind === "otp_not_received") {
      if (otpStep1 === "still_missing") return "raise-anchor-bio-otp-2";
      return "raise-anchor-bio-otp-1";
    }
    if (issueKind === "attendance_wrong") {
      return attendanceHod === "still" ? "raise-anchor-bio-absent-cit" : "raise-anchor-bio-absent-hod";
    }
    if (issueKind === "machine_problem") {
      if (machineProblem === "") return "raise-anchor-bio-machine-kind";
      return machineVendor === "still" ? "raise-anchor-bio-machine-cit" : "raise-anchor-bio-machine-vendor";
    }
    return "raise-anchor-bio-issue-kind";
  }, [attendanceHod, issueKind, machineProblem, machineVendor, otpStep1, showLastResort, showProxyAndHistorySteps]);

  React.useEffect(() => {
    if (!onDraftChange) return;
    const snapshot: BiometricDraftSnapshot = {
      mode,
      skipConfirmed,
      skipNote,
      issueKind,
      winVersion,
      portalOutcome,
      lastResortOutcome,
      accountContext,
      colleagueTargetTicket,
      resetAdviceAck,
      otpStep1,
      otpStep2,
      attendanceHod,
      machineProblem,
      machineVendor,
    };
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastSnapshotJsonRef.current) return;
    lastSnapshotJsonRef.current = serialized;
    onDraftChange(snapshot, activeAnchor);
  }, [
    accountContext,
    activeAnchor,
    attendanceHod,
    colleagueTargetTicket,
    issueKind,
    machineProblem,
    machineVendor,
    mode,
    onDraftChange,
    otpStep1,
    otpStep2,
    lastResortOutcome,
    portalOutcome,
    resetAdviceAck,
    skipConfirmed,
    skipNote,
    winVersion,
  ]);

  return (
    <div className="space-y-4 rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
      {/* Header & Non-Blocking Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-500/15 pb-3.5 dark:border-sky-400/15">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <Fingerprint className="size-4.5 shrink-0 text-sky-600 dark:text-sky-300" />
            <p className="text-[0.875rem] font-bold text-ink">
              Guided Biometric Portal Check
            </p>
            <Badge tone="info">Co-operation Solicited</Badge>
          </div>
          <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-soft">
            Most Biometric issues (login page not opening, password mismatch,
            missing OTP, wrong attendance or a face-reading machine fault) are
            solved by the targeted checks below.
          </p>
        </div>

        <div
          role="group"
          aria-label="Biometric check preference"
          className="inline-grid grid-cols-2 rounded-full border border-sky-500/20 bg-white/75 p-1 dark:border-sky-400/20 dark:bg-white/[0.04]"
        >
          <button
            type="button"
            onClick={() => setMode("guided")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.75rem] font-bold transition",
              mode === "guided"
                ? "bg-gradient-to-r from-primary-500 to-primary-700 text-white shadow-sm"
                : "text-ink-soft hover:text-ink"
            )}
          >
            <Sparkles className="size-3.5" />
            Quick Check
          </button>
          <button
            type="button"
            onClick={() => setMode("skip_visit")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.75rem] font-bold transition",
              mode === "skip_visit"
                ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-sm"
                : "text-ink-soft hover:text-ink"
            )}
          >
            <UserCheck className="size-3.5" />
            Skip &amp; Raise Directly
          </button>
        </div>
      </div>

      {mode === "skip_visit" ? (
        <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 dark:border-amber-400/25 dark:bg-amber-950/30">
          <div className="flex items-start gap-2.5 text-[0.8125rem] leading-relaxed text-ink">
            <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
            <div>
              <p className="font-bold">Direct Support Option</p>
              <p className="mt-0.5 text-ink-soft">
                If you cannot do these checks now, tick the box below and
                raise the complaint directly.
              </p>
            </div>
          </div>

          <Textarea
            rows={2}
            value={skipNote}
            onChange={(e) => setSkipNote(e.target.value)}
            placeholder="Write here if you want (for example: I do not have my phone with me)..."
            aria-label="Optional note"
            />

          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition",
              skipConfirmed
                ? "border-emerald-500/45 bg-emerald-500/10 text-ink dark:border-emerald-400/45"
                : "border-line bg-white/75 text-ink/90 hover:border-amber-500/45 dark:bg-white/[0.04]"
            )}
          >
            <input
              type="checkbox"
              checked={skipConfirmed}
              onChange={(e) => setSkipConfirmed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-amber-600"
            />
            <span className="text-[0.8125rem] font-semibold leading-snug">
              I cannot do these checks now. Please raise this Biometric
              complaint.
            </span>
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Step 1: Select Specific Biometric Symptom */}
          <div id="raise-anchor-bio-issue-kind">
            <p className="text-[0.8125rem] font-bold text-ink">
              1. Which Biometric problem are you facing?{" "}
              <span className="text-red-500">*</span>
            </p>
            {SYMPTOM_GROUPS.map((group) => (
              <div key={group.caption} className="mt-2.5 first:mt-2">
                <p className="mb-1.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-ink-soft">
                  {group.caption}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {group.items.map((item) => (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => handleSelectIssueKind(item.kind)}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3.5 py-3 text-left transition",
                        issueKind === item.kind
                          ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/25 dark:border-sky-400/60"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      <span className="block text-[0.8125rem] font-bold text-ink">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[0.7rem] text-ink-soft">
                        {item.note}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* BRANCH 1: PORTAL LOGIN PAGE NOT APPEARING */}
          {issueKind === "portal_not_opening" && !isResolvedByUser && (
            <div className="space-y-4 rounded-xl border border-sky-500/30 bg-white/70 p-4 dark:border-sky-400/25 dark:bg-white/[0.03]">
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[0.75rem] text-ink">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                <span>
                  Because you signed in to IMS on this PC, your{" "}
                  <strong>DSP Intranet connection is working properly</strong>.
                </span>
              </div>

              {/* Check 1A: Windows OS Version + [Win] + [Pause/Break] */}
              <div id="raise-anchor-bio-os-version">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                      Step A
                    </span>
                    <p className="text-[0.8125rem] font-bold text-ink">
                      What is your Windows OS version?{" "}
                      <span className="text-red-500">*</span>
                    </p>
                  </div>

                  {/* Keyboard shortcut tip: Windows key (four squares) + Pause/Break */}
                  <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[0.6875rem] font-semibold text-ink">
                    <span>Not sure? Press</span>
                    <WindowsKey size="sm" />
                    <span>+</span>
                    <KeyCap size="sm">Pause / Break</KeyCap>
                    <span className="text-ink-soft">
                      (top-right of keyboard) to view OS &amp; 32/64-bit
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setWinVersion("win10_11")}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      winVersion === "win10_11"
                        ? "border-primary-500/55 bg-primary-500/15 text-ink"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    Windows 10 / Windows 11
                  </button>
                  <button
                    type="button"
                    onClick={() => setWinVersion("win8")}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      winVersion === "win8"
                        ? "border-primary-500/55 bg-primary-500/15 text-ink"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    Windows 8 / 8.1
                  </button>
                  <button
                    type="button"
                    onClick={() => setWinVersion("win7")}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      winVersion === "win7"
                        ? "border-amber-500/55 bg-amber-500/15 text-ink"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    Windows 7
                  </button>
                </div>
              </div>

              {/* Steps B, C, D: the same order for every Windows version. proxy exceptions -> clean history -> check */}
              {showProxyAndHistorySteps && (
                <div
                  id="raise-anchor-bio-proxy-cache"
                  className="space-y-3.5 border-t border-sky-500/15 pt-3.5 dark:border-sky-400/15"
                >
                  {/* Step B: Proxy Exceptions (the usual fix) */}
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.08] p-3.5 dark:border-amber-400/30 dark:bg-amber-950/25">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                          Step B · Most Common Fix
                        </span>
                        <p className="text-[0.8125rem] font-bold text-ink">
                          Check the Windows Proxy Settings, Especially the Exceptions
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProxyModalTab("windows");
                          setProxyModalOpen(true);
                        }}
                        className={PROXY_TRIGGER_CLASS}
                      >
                        Windows Proxy Visual Guide
                      </button>
                    </div>

                    <p className="mt-1.5 text-[0.75rem] leading-relaxed text-ink-soft">
                      Open the <strong className="text-ink">Exceptions</strong>{" "}
                      box in <strong className="text-ink">Windows Proxy</strong>{" "}
                      (see guide), <strong className="text-ink">delete</strong>{" "}
                      everything currently inside, copy-paste the exact text
                      below, and close all open dialog boxes one by one by
                      clicking <strong className="text-ink">OK</strong>:
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-[0.75rem] font-bold text-ink">
                        Copy Exceptions:
                      </span>
                      <CopyExceptionsChip />
                    </div>
                  </div>

                  {/* Step C: clean history */}
                  <div className="rounded-xl border border-violet-500/30 bg-violet-500/[0.07] p-3.5 dark:border-violet-400/25 dark:bg-violet-950/25">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                          Step C
                        </span>
                        <p className="text-[0.8125rem] font-bold text-ink">
                          Clear Browser History Completely &amp; Open Biometric via www.dsp.com
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setHistoryGuideOpen(true)}
                        className={PROXY_TRIGGER_CLASS}
                      >
                        Clear History Visual Guide
                      </button>
                    </div>
                    <ol className="mt-2 list-decimal space-y-1 pl-5 text-[0.75rem] leading-relaxed text-ink/90">
                      <li>
                        Open Google Chrome and press{" "}
                        <KeyCap size="sm">Ctrl</KeyCap> +{" "}
                        <KeyCap size="sm">H</KeyCap> to open History.
                      </li>
                      <li>
                        On the left, click{" "}
                        <strong>Clear browsing data</strong> /{" "}
                        <strong>Delete browsing data</strong>.
                      </li>
                      <li>
                        Select <strong>All time</strong> (if not shown at top on
                        older Chrome, click the <strong>Advanced</strong> tab
                        first and pick <strong>All time</strong> from the
                        dropdown).
                      </li>
                      <li>
                        Keep these boxes ticked: browsing history, cookies,
                        cached files, download history, site settings and
                        hosted app data (see the guide). Leave{" "}
                        <strong>Passwords</strong> and <strong>Autofill</strong>{" "}
                        unticked, then click <strong>Clear data</strong> /{" "}
                        <strong>Delete data</strong>.
                      </li>
                      <li>
                        Wait until finished,{" "}
                        <strong>close Google Chrome completely</strong>, reopen
                        it, go to <code>www.dsp.com</code> first, and click the{" "}
                        <strong>Biometric</strong> link there.
                      </li>
                    </ol>

                    <div className="mt-3">
                      <ResumeAssurance
                        reason="close-browser"
                        anchorId="raise-anchor-bio-proxy-cache"
                      />
                    </div>
                  </div>

                  {/* Step D: check */}
                  <div>
                    <p className="text-[0.75rem] font-bold text-ink">
                      <span className="mr-1.5 inline-flex items-center rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 px-2 py-0.5 text-[0.625rem] font-extrabold uppercase tracking-wider text-white">
                        Step D
                      </span>
                      After setting the Proxy Exceptions and clearing the
                      history, did the Biometric login page open?
                    </p>
                    <OutcomeGroup value={portalOutcome} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPortalOutcome("resolved");
                          setLastResortOutcome("");
                        }}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                          portalOutcome === "resolved"
                            ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                        )}
                      >
                        Yes — Biometric login page opens now!
                      </button>
                      <button
                        type="button"
                        onClick={() => setPortalOutcome("still_blocked")}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                          portalOutcome === "still_blocked"
                            ? "border-rose-500/55 bg-rose-500/15 text-ink"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                        )}
                      >
                        No — Still not opening (show me the last option)
                      </button>
                    </OutcomeGroup>
                  </div>

                  {/* Step E: the last resort, only after a failed check */}
                  {showLastResort && (
                    <div
                      id="raise-anchor-bio-last-resort"
                      className="space-y-3 rounded-xl border border-rose-500/35 bg-rose-500/[0.07] p-3.5 dark:border-rose-400/30 dark:bg-rose-950/25"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-gradient-to-r from-rose-500 to-red-600 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                          Step E · Last Option
                        </span>
                        <p className="text-[0.8125rem] font-bold text-ink">
                          Try ONE of these two, then check Biometric again
                        </p>
                      </div>
                      {oldWindows && (
                        <p className="text-[0.75rem] leading-relaxed text-ink-soft">
                          Google no longer offers Chrome download for{" "}
                          {winVersion === "win7" ? "Windows 7" : "Windows 8"} on
                          its website. The newest Chrome that works on it is
                          version 109, so do not look for it on the Internet:
                          use the <strong className="text-ink">Download</strong>{" "}
                          button in Option 2 below.
                        </p>
                      )}

                      <div className="rounded-lg border border-l-4 border-line border-l-sky-500 bg-white/80 p-3 text-[0.75rem] leading-relaxed text-ink dark:border-l-sky-400 dark:bg-white/[0.04]">
                        <OptionHeading n={1} tone="sky">
                          Try another browser
                        </OptionHeading>
                        <p className="mt-0.5 text-ink-soft">
                          Open <strong className="text-ink">Microsoft Edge</strong>{" "}
                          or <strong className="text-ink">Mozilla Firefox</strong>,
                          go to <code>www.dsp.com</code> and click{" "}
                          <strong className="text-ink">Biometric</strong>.
                          Edge uses the Windows proxy settings you fixed in
                          Step B. Firefox keeps its own proxy settings and
                          needs the exceptions in a different format.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setProxyModalTab("firefox");
                            setProxyModalOpen(true);
                          }}
                          className={cn(PROXY_TRIGGER_CLASS, "mt-2")}
                        >
                          Firefox Proxy Visual Guide
                        </button>
                        <ResumeHint variant="keep-open" className="mt-2" />
                      </div>

                      <div className="rounded-lg border border-l-4 border-line border-l-violet-500 bg-white/80 p-3 text-[0.75rem] leading-relaxed text-ink dark:border-l-violet-400 dark:bg-white/[0.04]">
                        <OptionHeading n={2} tone="violet">
                          Remove Google Chrome and install it fresh
                        </OptionHeading>
                        <ol className="mt-1 list-decimal space-y-1 pl-5 text-ink/90">
                          <li>
                            {winVersion === "win10_11" ? (
                              <>
                                Open <strong>Settings → Apps</strong>, click{" "}
                                <strong>Google Chrome</strong> and press{" "}
                                <strong>Uninstall</strong>.
                              </>
                            ) : (
                              <>
                                Open <strong>Start → Control Panel → Programs
                                and Features</strong> (Uninstall a program),
                                click <strong>Google Chrome</strong> and press{" "}
                                <strong>Uninstall</strong>.
                              </>
                            )}{" "}
                            If it asks, tick{" "}
                            <strong>Also delete your browsing data</strong>.{" "}
                            <button
                              type="button"
                              onClick={() => setUninstallGuideOpen(true)}
                              className={PROXY_TRIGGER_CLASS}
                            >
                              Uninstall Visual Guide
                            </button>
                          </li>
                          <li>
                            Install it again.{" "}
                            {oldWindows ? (
                              <>Press the button below for your PC</>
                            ) : (
                              <>
                                <strong>If your PC has Internet</strong>, open
                                another browser and install Chrome from{" "}
                                <code>google.com/chrome</code>.{" "}
                                <strong>If not</strong>, press the button below
                                for your PC
                              </>
                            )}{" "}
                            (not sure if it is 32-bit or 64-bit? Press{" "}
                            <WindowsKey size="sm" /> + <KeyCap size="sm">Pause / Break</KeyCap>{" "}
                            and read &ldquo;System type&rdquo;).
                          </li>
                          <li>
                            Open the new Chrome, go to <code>www.dsp.com</code>{" "}
                            and click <strong>Biometric</strong>.
                          </li>
                        </ol>
                        <div className="mt-2 flex flex-wrap items-start gap-2">
                          <DownloadButton
                            href="/api/downloads/chrome?arch=x64"
                            label="Download Google Chrome (64-bit)"
                            fallbackFilename="ChromeStandaloneSetup64.exe"
                          />
                          <DownloadButton
                            href="/api/downloads/chrome?arch=x86"
                            label="Download Google Chrome (32-bit)"
                            fallbackFilename="ChromeStandaloneSetup32.exe"
                          />
                        </div>
                        <div className="mt-3">
                          <ResumeAssurance
                            reason="close-browser"
                            anchorId="raise-anchor-bio-last-resort"
                          />
                        </div>
                      </div>

                      <div>
                        <p className="text-[0.75rem] font-bold text-ink">
                          After trying one of these, did the Biometric login
                          page open?
                        </p>
                        <OutcomeGroup value={lastResortOutcome} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => setLastResortOutcome("resolved")}
                            className={cn(
                              "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                              lastResortOutcome === "resolved"
                                ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                                : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                            )}
                          >
                            Yes — Biometric login page opens now!
                          </button>
                          <button
                            type="button"
                            onClick={() => setLastResortOutcome("still_blocked")}
                            className={cn(
                              "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                              lastResortOutcome === "still_blocked"
                                ? "border-rose-500/55 bg-rose-500/15 text-ink"
                                : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                            )}
                          >
                            No — Still not opening (Proceed to raise incident)
                          </button>
                        </OutcomeGroup>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* BRANCH 2: LOGIN PAGE APPEARS, BUT CREDENTIALS FAIL */}
          {issueKind === "login_fails" && !isResolvedByUser && (
            <div
              id="raise-anchor-bio-login-context"
              className="space-y-3.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.07] p-4 dark:border-amber-400/25 dark:bg-amber-950/25"
            >
              <div className="flex items-start gap-2.5">
                <KeyRound className="mt-0.5 size-4.5 shrink-0 text-amber-600 dark:text-amber-300" />
                <div className="text-[0.8125rem] leading-relaxed text-ink">
                  <p className="font-bold">
                    ESS, IMS &amp; Biometric Share the Same Credentials
                  </p>
                  <p className="mt-0.5 text-ink-soft">
                    Because you logged in to IMS just now, your password is
                    valid. The only resolution here is for Admin to reset your{" "}
                    <strong className="text-ink">ESS password</strong> to a
                    temporary default password—so{" "}
                    <strong className="text-ink">
                      please raise this incident through a colleague&apos;s IMS
                      login
                    </strong>{" "}
                    rather than your own (otherwise resetting it will block your
                    own IMS login until changed).
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[0.8125rem] font-bold text-ink">
                  Whose IMS login is currently signed in right now?{" "}
                  <span className="text-red-500">*</span>
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountContext("own_account");
                      setResetAdviceAck(false);
                    }}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      accountContext === "own_account"
                        ? "border-amber-500/55 bg-amber-500/15 text-ink"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    My Own IMS Account ({currentUserName ?? "Current User"})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountContext("colleague_account");
                      setResetAdviceAck(false);
                    }}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      accountContext === "colleague_account"
                        ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    Colleague&apos;s / Admin Account (Raising for someone else)
                  </button>
                </div>
              </div>

              {accountContext === "own_account" && (
                <div className="space-y-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-[0.75rem] leading-relaxed text-ink">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    <div>
                      <p className="font-bold">
                        Recommended: Log Out &amp; Raise via a Colleague&apos;s
                        IMS Account
                      </p>
                      <p className="mt-0.5 text-ink-soft">
                        If Admin resets your ESS password while this ticket is
                        under your own ID, you will need a colleague or the
                        default password flow to regain access.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={handleLogoutForColleague}
                      className="gap-1.5"
                    >
                      <LogOut className="size-3.5" />
                      Log Out Now So a Colleague Can Sign In
                    </Button>
                  </div>
                </div>
              )}

              {accountContext === "colleague_account" && (
                <div className="space-y-3 rounded-xl border border-sky-500/25 bg-white/75 p-3.5 dark:border-sky-400/20 dark:bg-white/[0.04]">
                  <TicketNoInput
                    label="Affected Colleague's 6-Digit Ticket No."
                    name="biometricColleagueTicket"
                    required
                    placeholder="Enter 6-digit ticket number"
                    value={colleagueTargetTicket}
                    onChange={setColleagueTargetTicket}
                    error={
                      colleagueTicketIsSelf
                        ? "Ticket number matches your own signed-in account. Please select My Own Account above or enter your colleague's ticket number."
                        : ""
                    }
                    icon={<Users className="size-4" />}
                  />
                </div>
              )}

              {(accountContext === "own_account" ||
                (accountContext === "colleague_account" &&
                  isValidColleagueTicket &&
                  !colleagueTicketIsSelf)) && (
                <div className="space-y-3 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-[0.75rem] leading-relaxed text-ink">
                  <p className="font-bold">
                    Mandatory Instructions After Admin Resets ESS Password:
                  </p>
                  <ol className="list-decimal space-y-1 pl-5 text-ink/90">
                    <li>
                      Admin resets the password to a temporary{" "}
                      <strong>default password</strong>.
                    </li>
                    <li>
                      Log in to <strong>ESS first</strong> with that default
                      password and immediately change it to your own password (
                      <strong>must NOT match your last 5 passwords</strong>).
                    </li>
                    <li className="rounded-lg border-2 border-rose-500/60 bg-rose-500/12 px-2.5 py-2 marker:font-extrabold marker:text-rose-600 dark:border-rose-400/55 dark:bg-rose-500/15 dark:marker:text-rose-300">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-rose-600 to-red-600 px-2.5 py-1 text-[0.875rem] font-extrabold text-white shadow-sm ring-1 ring-rose-300/60">
                        <Clock className="size-4 shrink-0" />
                        Wait at least 30 minutes
                      </span>{" "}
                      <strong>after changing the ESS password</strong> before
                      attempting to log in to <strong>Biometric</strong>. Then
                      the same password will work across ESS, IMS, and
                      Biometric seamlessly.
                    </li>
                  </ol>

                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 font-semibold transition",
                      resetAdviceAck
                        ? "border-emerald-500/50 bg-emerald-500/12 text-ink"
                        : "border-line bg-white/75 text-ink/90 dark:bg-white/[0.04]"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={resetAdviceAck}
                      onChange={(e) => setResetAdviceAck(e.target.checked)}
                      className="mt-0.5 size-4 shrink-0 cursor-pointer accent-sky-600"
                    />
                    <span>
                      {accountContext === "own_account"
                        ? "I understand the lockout risk and 30-minute ESS password instructions — proceed anyway."
                        : "I have noted these post-reset & 30-minute wait instructions for my colleague."}
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* BRANCH 3: OTP NOT RECEIVED ON MOBILE */}
          {issueKind === "otp_not_received" && !isResolvedByUser && (
            <div className="space-y-4">
              {/* OTP Step 1: Mobile Restart + SMS Inbox Cleanup */}
              <div
                id="raise-anchor-bio-otp-1"
                className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4 dark:border-amber-400/25 dark:bg-amber-950/25"
              >
                <div className="flex items-start gap-2.5">
                  <Smartphone className="mt-0.5 size-4.5 shrink-0 text-amber-600 dark:text-amber-300" />
                  <div className="text-[0.8125rem] leading-relaxed text-ink">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                        OTP Check 1
                      </span>
                      <p className="font-bold">
                        Restart Your Mobile Phone &amp; Clear Old SMS
                      </p>
                    </div>
                    <p className="mt-1 text-ink-soft">
                      Sometimes the mobile SMS app hangs or gets overcrowded so
                      new OTPs fail to arrive. Please{" "}
                      <strong className="text-ink">
                        restart your mobile phone
                      </strong>{" "}
                      and{" "}
                      <span className="inline-flex items-center gap-1 font-semibold text-ink">
                        <Trash2 className="size-3.5 text-amber-600 dark:text-amber-300" />
                        delete unwanted old SMS
                      </span>{" "}
                      from your inbox, then request OTP again.
                    </p>
                  </div>
                </div>

                <OutcomeGroup value={otpStep1} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setOtpStep1("resolved")}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      otpStep1 === "resolved"
                        ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    Yes — OTP arrived after restarting / clearing inbox!
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep1("still_missing");
                      setOtpStep2("");
                    }}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      otpStep1 === "still_missing"
                        ? "border-rose-500/55 bg-rose-500/12 text-ink ring-1 ring-rose-500/25"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    No — OTP still not received
                  </button>
                </OutcomeGroup>
              </div>

              {/* OTP Step 2: Check Spam and Blocked in Google Messages */}
              {otpStep1 === "still_missing" && (
                <div
                  id="raise-anchor-bio-otp-2"
                  className="space-y-3 rounded-xl border border-sky-500/30 bg-white/75 p-4 dark:border-sky-400/25 dark:bg-white/[0.03]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-gradient-to-r from-violet-500 to-purple-600 px-2.5 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wider text-white shadow-sm">
                          OTP Check 2
                        </span>
                        <p className="text-[0.8125rem] font-bold text-ink">
                          Check &ldquo;Spam and blocked&rdquo; in SMS App
                        </p>
                      </div>
                      <ol className="mt-2 list-decimal space-y-1 pl-5 text-[0.75rem] leading-relaxed text-ink-soft">
                        <li>
                          Open <strong>Google Messages</strong> on your phone and
                          tap your <strong>Profile Icon</strong> (top right).
                        </li>
                        <li>
                          Tap <strong>Spam and blocked</strong> and check if the
                          Biometric OTP SMS is sitting there.
                        </li>
                        <li>
                          If found, tap that message once and tap{" "}
                          <strong>Report as safe</strong> /{" "}
                          <strong>Not spam</strong> — it moves straight to your
                          Inbox permanently.
                        </li>
                      </ol>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOtpModalOpen(true)}
                      className={PROXY_TRIGGER_CLASS}
                    >
                      <MessageSquareWarning className="size-3.5" />
                      View SMS Screenshots Guide
                    </button>
                  </div>

                  <OutcomeGroup value={otpStep2} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setOtpStep2("resolved")}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                        otpStep2 === "resolved"
                          ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      Found in Spam &amp; marked Not Spam — Fixed!
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtpStep2("still_missing")}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                        otpStep2 === "still_missing"
                          ? "border-primary-500/55 bg-primary-500/15 text-ink ring-1 ring-primary-500/25"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      Not in Spam either — Proceed <ArrowRight className="inline size-3.5" />
                    </button>
                  </OutcomeGroup>
                </div>
              )}
            </div>
          )}

          {/* BRANCH 4: THE PORTAL SHOWS ABSENT, BUT THE PERSON WAS PRESENT */}
          {issueKind === "attendance_wrong" && !isResolvedByUser && (
            <AbsentBranch hod={attendanceHod} onHod={(next) => setAttendanceHod(attendanceHod === next ? "" : next)} />
          )}

          {/* BRANCH 5: THE FACE-READING MACHINE */}
          {issueKind === "machine_problem" && !isResolvedByUser && (
            <MachineBranch
              problem={machineProblem}
              onProblem={(next) => {
                setMachineProblem(next);
                setMachineVendor("");
              }}
              vendor={machineVendor}
              onVendor={(next) => setMachineVendor(machineVendor === next ? "" : next)}
            />
          )}

          {/* Celebratory Self-Solved State */}
          {isResolvedByUser && (
            <ResolvedExitCard
              title="Great! Your Biometric issue is resolved"
              onExit={onResetForm}
              onUndo={() => {
                setPortalOutcome("");
                setLastResortOutcome("");
                setOtpStep1("");
                setOtpStep2("");
                setAttendanceHod("");
                setMachineVendor("");
              }}
            >
              Thank you for your co-operation. Since the troubleshooting steps resolved it, you do not need to submit an incident.
            </ResolvedExitCard>
          )}
        </div>
      )}

      {mode === "guided" && !isResolvedByUser && !(
        (issueKind === "portal_not_opening" &&
          portalOutcome === "still_blocked") ||
        (issueKind === "login_fails" &&
          resetAdviceAck &&
          (accountContext === "own_account" ||
            (accountContext === "colleague_account" &&
              isValidColleagueTicket &&
              !colleagueTicketIsSelf))) ||
        (issueKind === "otp_not_received" &&
          otpStep1 === "still_missing" &&
          otpStep2 === "still_missing") ||
        (issueKind === "attendance_wrong" && attendanceHod === "still") ||
        (issueKind === "machine_problem" &&
          machineProblem !== "" &&
          machineVendor === "still")
      ) && (
        <div className="flex items-center gap-2 rounded-xl border border-sky-500/20 bg-white/60 px-3 py-2 text-[0.75rem] text-ink-soft dark:border-sky-400/15 dark:bg-white/[0.03]">
          <ShieldAlert className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
          <span>
            Complete the quick Biometric check above to unlock Step 2 — or
            choose <strong>Skip &amp; Raise Directly</strong> above if needed.
          </span>
        </div>
      )}

      <WindowsProxyGuideModal
        open={proxyModalOpen}
        onOpenChange={setProxyModalOpen}
        initialTab={proxyModalTab}
      />
      <OtpSpamGuideModal open={otpModalOpen} onOpenChange={setOtpModalOpen} />
      <ChromeHistoryGuideModal
        open={historyGuideOpen}
        onOpenChange={setHistoryGuideOpen}
      />
      <ChromeUninstallGuideModal
        open={uninstallGuideOpen}
        onOpenChange={setUninstallGuideOpen}
      />
    </div>
  );
}
