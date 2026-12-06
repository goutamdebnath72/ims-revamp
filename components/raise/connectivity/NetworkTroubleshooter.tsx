"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Info,
  Laptop,
  MonitorCheck,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  WifiOff,
  Wrench,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { LanPortVisual } from "@/components/raise/connectivity/LanPortVisual";
import { WindowsProxyGuideModal } from "@/components/raise/connectivity/WindowsProxyGuideModal";
import { SapIlinkClientChecks } from "@/components/raise/connectivity/SapIlinkClientChecks";
import { ResumeAssurance } from "@/components/raise/resume/ResumeAssurance";
import { ResumeHint } from "@/components/raise/resume/ResumeHint";
import { isConnectivityIncidentType } from "@/components/raise/constants";
import type {
  ConnectivityDraftSnapshot,
  ConnectivityTriageState,
} from "@/components/raise/types";
import { cn } from "@/lib/cn";
import type { IncidentTypeDTO } from "@/lib/types";

export { isConnectivityIncidentType, type ConnectivityTriageState };

const DAILY_SERVICES = [
  {
    id: "dsp_com",
    label: "www.dsp.com (Intranet)",
    hint: "Available on every DSP PC",
    optional: false,
    naLabel: "",
    icon: Globe,
  },
  {
    id: "sap",
    label: "SAP",
    hint: "Optional software on PC",
    optional: true,
    naLabel: "Not Installed",
    icon: Laptop,
  },
  {
    id: "ilink",
    label: "iLink",
    hint: "Optional software on PC",
    optional: true,
    naLabel: "Not Installed",
    icon: Wrench,
  },
  {
    id: "internet",
    label: "Internet (Google / sail.in)",
    hint: "Only if Windows Proxy is set",
    optional: true,
    naLabel: "Proxy Not Set / N/A",
    icon: WifiOff,
  },
] as const;

const PROXY_TRIGGER_CLASS =
  "inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[0.75rem] font-extrabold text-white shadow-[0_2px_10px_-2px_rgb(245_158_11/0.65)] ring-1 ring-amber-300/60 transition hover:from-amber-600 hover:to-orange-600 dark:from-amber-400 dark:to-orange-500 dark:text-slate-950";

type ServiceId = (typeof DAILY_SERVICES)[number]["id"];
type ServiceStatus = "" | "open" | "not_open" | "not_applicable";

const INITIAL_SERVICE_STATUS: Record<ServiceId, ServiceStatus> = {
  dsp_com: "",
  sap: "",
  ilink: "",
  internet: "",
};

function findMatchingTypeName(
  types: IncidentTypeDTO[],
  matcher: (lower: string) => boolean
): string | null {
  const hit = types.find((t) => matcher(t.name.trim().toLowerCase()));
  return hit ? hit.name : null;
}

export interface NetworkTroubleshooterProps {
  selectedIncidentType: string;
  availableIncidentTypes: IncidentTypeDTO[];
  onSwitchIncidentType: (nextTypeName: string) => void;
  onResetForm: () => void;
  onStateChange: (state: ConnectivityTriageState) => void;
  initialDraft?: ConnectivityDraftSnapshot | null;
  draftVersion?: number;
  onDraftChange?: (
    snapshot: ConnectivityDraftSnapshot,
    lastAnchor: string
  ) => void;
}

export function NetworkTroubleshooter({
  selectedIncidentType,
  availableIncidentTypes,
  onSwitchIncidentType,
  onResetForm,
  onStateChange,
  initialDraft,
  draftVersion = 0,
  onDraftChange,
}: NetworkTroubleshooterProps) {
  const [mode, setMode] = React.useState<"guided" | "skip_visit">("guided");
  const [skipConfirmed, setSkipConfirmed] = React.useState(false);
  const [skipNote, setSkipNote] = React.useState("");
  const [proxyModalOpen, setProxyModalOpen] = React.useState(false);

  const [serviceStatus, setServiceStatus] = React.useState<
    Record<ServiceId, ServiceStatus>
  >(INITIAL_SERVICE_STATUS);
  const [forcedPartialFromRestart, setForcedPartialFromRestart] =
    React.useState(false);
  const [restartedBeforePartial, setRestartedBeforePartial] =
    React.useState(false);

  // App-specific SAP & iLink diagnostic sub-checks
  const [sapShortcutPresent, setSapShortcutPresent] = React.useState<
    "" | "present" | "missing"
  >("");
  const [sapLogonEntriesStatus, setSapLogonEntriesStatus] = React.useState<
    "" | "entries_present" | "entries_missing" | "dialog_not_opening"
  >("");
  const [sapPatchOutcome, setSapPatchOutcome] = React.useState<
    "" | "resolved" | "still_missing"
  >("");
  const [sapPatchDownloading, setSapPatchDownloading] = React.useState(false);
  const [sapPatchDownloaded, setSapPatchDownloaded] = React.useState(false);
  const [sapPatchError, setSapPatchError] = React.useState("");
  const [sapRestartOutcome, setSapRestartOutcome] = React.useState<
    "" | "resolved" | "still_blocked"
  >("");
  const [ilinkShortcutPresent, setIlinkShortcutPresent] = React.useState<
    "" | "present" | "missing"
  >("");

  const [partialOutcome, setPartialOutcome] = React.useState<
    "" | "resolved" | "proceed"
  >("");
  const [afterRestartOutcome, setAfterRestartOutcome] = React.useState<
    "" | "resolved" | "partial" | "still_down"
  >("");
  const [lanLightsOutcome, setLanLightsOutcome] = React.useState<
    "" | "off" | "blinking_ok"
  >("");
  const [tenMinWaitOutcome, setTenMinWaitOutcome] = React.useState<
    "" | "resolved" | "still_down"
  >("");

  const setOneServiceStatus = (id: ServiceId, next: ServiceStatus) => {
    const resolvedNext = serviceStatus[id] === next ? "" : next;
    setServiceStatus((prev) => ({
      ...prev,
      [id]: resolvedNext,
    }));
    if (id === "sap" && resolvedNext !== "not_open") {
      setSapShortcutPresent("");
      setSapLogonEntriesStatus("");
      setSapPatchOutcome("");
      setSapPatchDownloaded(false);
      setSapPatchError("");
      setSapRestartOutcome("");
    }
    if (id === "ilink" && resolvedNext !== "not_open") {
      setIlinkShortcutPresent("");
    }
    setForcedPartialFromRestart(false);
    setPartialOutcome("");
    setAfterRestartOutcome("");
    setLanLightsOutcome("");
    setTenMinWaitOutcome("");
  };

  const markRemainingNotApplicable = () => {
    setServiceStatus((prev) => {
      const next = { ...prev };
      DAILY_SERVICES.forEach((svc) => {
        if (svc.optional && next[svc.id] === "") {
          next[svc.id] = "not_applicable";
        }
      });
      return next;
    });
  };

  const openServices = React.useMemo(
    () => DAILY_SERVICES.filter((s) => serviceStatus[s.id] === "open"),
    [serviceStatus]
  );
  const failingServices = React.useMemo(
    () =>
      DAILY_SERVICES.filter((s) => serviceStatus[s.id] === "not_open").map(
        (s) => s.id
      ),
    [serviceStatus]
  );
  const notApplicableServices = React.useMemo(
    () =>
      DAILY_SERVICES.filter((s) => serviceStatus[s.id] === "not_applicable"),
    [serviceStatus]
  );
  const failingLabels = React.useMemo(
    () =>
      failingServices.map(
        (id) => DAILY_SERVICES.find((s) => s.id === id)?.label ?? id
      ),
    [failingServices]
  );

  const allServicesAnswered = DAILY_SERVICES.every(
    (s) => serviceStatus[s.id] !== ""
  );
  const hasUnansweredOptional = DAILY_SERVICES.some(
    (s) => s.optional && serviceStatus[s.id] === ""
  );

  const outageScope: "" | "partial" | "total" = React.useMemo(() => {
    if (forcedPartialFromRestart && failingServices.length > 0) {
      return "partial";
    }
    if (openServices.length > 0 && failingServices.length > 0) {
      return "partial";
    }
    if (
      allServicesAnswered &&
      failingServices.length > 0 &&
      openServices.length === 0
    ) {
      return "total";
    }
    return "";
  }, [
    allServicesAnswered,
    failingServices.length,
    forcedPartialFromRestart,
    openServices.length,
  ]);

  const recommendedTypeName = React.useMemo(() => {
    const currentLower = selectedIncidentType.trim().toLowerCase();
    if (
      outageScope === "total" &&
      (lanLightsOutcome === "off" || tenMinWaitOutcome === "still_down")
    ) {
      if (currentLower === "network") return null;
      return findMatchingTypeName(availableIncidentTypes, (l) => l === "network");
    }

    if (outageScope === "partial" && failingServices.length === 1) {
      const only = failingServices[0];
      if (
        only === "internet" &&
        currentLower !== "internet" &&
        !currentLower.includes("sail.in")
      ) {
        return findMatchingTypeName(
          availableIncidentTypes,
          (l) => l === "internet"
        );
      }
      if (only === "dsp_com" && !currentLower.includes("dsp.com")) {
        return findMatchingTypeName(availableIncidentTypes, (l) =>
          l.includes("dsp.com")
        );
      }
      if (only === "sap" && !currentLower.includes("sap connectivity")) {
        return findMatchingTypeName(availableIncidentTypes, (l) =>
          l.includes("sap connectivity")
        );
      }
    }

    return null;
  }, [
    availableIncidentTypes,
    failingServices,
    lanLightsOutcome,
    outageScope,
    selectedIncidentType,
    tenMinWaitOutcome,
  ]);

  const sapSubCheckComplete =
    !failingServices.includes("sap") ||
    sapShortcutPresent === "missing" ||
    (sapShortcutPresent === "present" &&
      (sapLogonEntriesStatus === "entries_present" ||
        (sapLogonEntriesStatus === "entries_missing" &&
          sapPatchOutcome === "still_missing") ||
        (sapLogonEntriesStatus === "dialog_not_opening" &&
          sapRestartOutcome === "still_blocked")));

  const ilinkSubCheckComplete =
    !failingServices.includes("ilink") || ilinkShortcutPresent !== "";

  const hasActionableNonSapFirstAid =
    failingServices.includes("dsp_com") ||
    failingServices.includes("internet") ||
    (failingServices.includes("ilink") && ilinkShortcutPresent === "present");

  const partialSubChecksReady =
    sapSubCheckComplete &&
    ilinkSubCheckComplete &&
    (!forcedPartialFromRestart || openServices.length > 0);

  const handleDownloadSapLifeline = async () => {
    setSapPatchDownloading(true);
    setSapPatchError("");
    try {
      const response = await fetch("/api/downloads/saplifeline");
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setSapPatchError(
          body?.error ??
            "SAPLIFELINE patch file is not yet available on the server."
        );
        return;
      }
      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const filenameMatch = disposition.match(/filename="?([^"]+)"?/i);
      const filename = filenameMatch?.[1] || "SAPLIFELINE.exe";
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setSapPatchDownloaded(true);
    } catch {
      setSapPatchError(
        "Unable to download SAPLIFELINE right now. Please try again."
      );
    } finally {
      setSapPatchDownloading(false);
    }
  };

  // Emit structured readiness + sequential Admin summary only on meaningful changes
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
              "=== Guided Connectivity Self-Check ===",
              "Selection: Request Visit Directly (user declined / unable to run self-checks).",
              ...(skipNote.trim()
                ? [`Requestor Note: ${skipNote.trim()}`]
                : []),
            ]
          : [],
      };
    } else if (
      partialOutcome === "resolved" ||
      sapPatchOutcome === "resolved" ||
      sapRestartOutcome === "resolved" ||
      afterRestartOutcome === "resolved" ||
      tenMinWaitOutcome === "resolved"
    ) {
      nextState = {
        isReadyToProceed: false,
        resolvedByUser: true,
        summaryLines: [],
      };
    } else if (
      outageScope === "partial" &&
      partialOutcome === "proceed" &&
      partialSubChecksReady
    ) {
      const openLabels = openServices.map((s) => s.label);
      const naLabels = notApplicableServices.map((s) => s.label);
      const sequentialSteps: string[] = [
        "=== Guided Connectivity Self-Check (Sequential Log) ===",
      ];
      let stepNum = 1;
      sequentialSteps.push(
        `${stepNum++}. PC Services Checked: Does Not Open: ${failingLabels.join(", ")}${openLabels.length > 0 ? ` | Opens: ${openLabels.join(", ")}` : ""}${naLabels.length > 0 ? ` | Not Installed / Proxy N/A: ${naLabels.join(", ")}` : ""}`
      );
      if (restartedBeforePartial) {
        sequentialSteps.push(
          `${stepNum++}. PC Restart & 30s Wait: Performed — partial recovery (some services opened; moved to application-level checks).`
        );
      }
      sequentialSteps.push(
        `${stepNum++}. Outage Scope: Application-level issue (10.141.x.x physical LAN active; other service(s) open).`
      );
      if (
        failingServices.includes("dsp_com") ||
        failingServices.includes("internet")
      ) {
        sequentialSteps.push(
          `${stepNum++}. Web / Windows Proxy Check: Reviewed browser hard-refresh & Windows Proxy guide (proxydc.saildsp.co.in:3128; bypass 10.*;128.*;www.dsp.com;*.saildsp.co.*).`
        );
      }
      if (failingServices.includes("sap")) {
        sequentialSteps.push(
          `${stepNum++}. SAP Desktop Shortcut Check: ${
            sapShortcutPresent === "missing"
              ? "NOT present on desktop (vanished / deleted — restore needed)."
              : "Present on desktop."
          }`
        );
        if (sapShortcutPresent === "present") {
          const logonLabel =
            sapLogonEntriesStatus === "entries_present"
              ? "SAP Logon opens cleanly with system options (incl. ECC Production), but login/connection fails."
              : sapLogonEntriesStatus === "entries_missing"
                ? "SAP Logon opens, but system options (e.g. ECC Production) are missing / blank."
                : "SAP Logon dialog box does not open at all on double-click.";
          sequentialSteps.push(`${stepNum++}. SAP Logon Dialog Check: ${logonLabel}`);
          if (
            sapLogonEntriesStatus === "entries_missing" &&
            sapPatchOutcome === "still_missing"
          ) {
            sequentialSteps.push(
              `${stepNum++}. SAPLIFELINE Patch Check: Offered SAPLIFELINE patch download (downloaded: ${sapPatchDownloaded ? "Yes" : "No"}) — user confirmed options/SAP login still fail.`
            );
          }
          if (
            sapLogonEntriesStatus === "dialog_not_opening" &&
            sapRestartOutcome === "still_blocked"
          ) {
            sequentialSteps.push(
              `${stepNum++}. SAP OS-Hang Recovery: Advised PC restart (repeated double-click hang on slow PC) — user restarted PC and confirmed SAP dialog still does not open.`
            );
          }
        }
      }
      if (failingServices.includes("ilink")) {
        sequentialSteps.push(
          `${stepNum++}. iLink Desktop Shortcut Check: ${
            ilinkShortcutPresent === "missing"
              ? "NOT present on desktop (vanished / deleted — restore needed)."
              : "Present on desktop (relaunch check advised)."
          }`
        );
      }
      sequentialSteps.push(
        `${stepNum++}. Final Confirmation: Confirmed issue persists after checks — proceed for C&IT / Executive action.`
      );
      nextState = {
        isReadyToProceed: true,
        resolvedByUser: false,
        summaryLines: sequentialSteps,
      };
    } else if (outageScope === "total" && afterRestartOutcome === "still_down") {
      const naLabels = notApplicableServices.map((s) => s.label);
      const step1Line = `1. PC Services Checked: Does Not Open: ${failingLabels.join(", ")}${naLabels.length > 0 ? ` | Not Installed / Proxy N/A: ${naLabels.join(", ")}` : ""}`;
      if (lanLightsOutcome === "off") {
        nextState = {
          isReadyToProceed: true,
          resolvedByUser: false,
          summaryLines: [
            "=== Guided Connectivity Self-Check (Sequential Log) ===",
            step1Line,
            "2. PC Restart & 30s Wait: Performed — no service restored after reboot.",
            "3. Rear LAN Port LEDs: OFF / not glowing (physical link issue — forward to Network Team).",
          ],
        };
      } else if (
        lanLightsOutcome === "blinking_ok" &&
        tenMinWaitOutcome === "still_down"
      ) {
        nextState = {
          isReadyToProceed: true,
          resolvedByUser: false,
          summaryLines: [
            "=== Guided Connectivity Self-Check (Sequential Log) ===",
            step1Line,
            "2. PC Restart & 30s Wait: Performed — no service restored after reboot.",
            "3. Rear LAN Port LEDs: Confirmed one light fixed and the other blinking (usually Amber blinking, Green fixed) - glowing properly.",
            "4. 10-Min Wait & Second Restart: Performed — still offline (C&IT Console PAX 42046 notified; forward to Network Team).",
          ],
        };
      }
    }

    const serialized = JSON.stringify(nextState);
    if (serialized !== lastEmittedRef.current) {
      lastEmittedRef.current = serialized;
      onStateChange(nextState);
    }
  }, [
    afterRestartOutcome,
    failingLabels,
    failingServices,
    ilinkShortcutPresent,
    lanLightsOutcome,
    mode,
    notApplicableServices,
    onStateChange,
    openServices,
    outageScope,
    partialOutcome,
    partialSubChecksReady,
    restartedBeforePartial,
    sapLogonEntriesStatus,
    sapPatchDownloaded,
    sapPatchOutcome,
    sapRestartOutcome,
    sapShortcutPresent,
    skipConfirmed,
    skipNote,
    tenMinWaitOutcome,
  ]);

  const appliedDraftVersionRef = React.useRef<number>(0);
  const lastSnapshotJsonRef = React.useRef<string>("");

  React.useEffect(() => {
    if (!initialDraft || draftVersion <= 0) return;
    if (appliedDraftVersionRef.current === draftVersion) return;
    appliedDraftVersionRef.current = draftVersion;

    const restoredSnapshot: ConnectivityDraftSnapshot = {
      mode: initialDraft.mode ?? "guided",
      skipConfirmed: Boolean(initialDraft.skipConfirmed),
      skipNote: initialDraft.skipNote ?? "",
      serviceStatus: initialDraft.serviceStatus ?? INITIAL_SERVICE_STATUS,
      forcedPartialFromRestart: Boolean(initialDraft.forcedPartialFromRestart),
      restartedBeforePartial: Boolean(initialDraft.restartedBeforePartial),
      sapShortcutPresent: initialDraft.sapShortcutPresent ?? "",
      sapLogonEntriesStatus: initialDraft.sapLogonEntriesStatus ?? "",
      sapPatchOutcome: initialDraft.sapPatchOutcome ?? "",
      sapPatchDownloaded: Boolean(initialDraft.sapPatchDownloaded),
      sapRestartOutcome: initialDraft.sapRestartOutcome ?? "",
      ilinkShortcutPresent: initialDraft.ilinkShortcutPresent ?? "",
      partialOutcome: initialDraft.partialOutcome ?? "",
      afterRestartOutcome: initialDraft.afterRestartOutcome ?? "",
      lanLightsOutcome: initialDraft.lanLightsOutcome ?? "",
      tenMinWaitOutcome: initialDraft.tenMinWaitOutcome ?? "",
    };

    lastSnapshotJsonRef.current = JSON.stringify(restoredSnapshot);
    setMode(restoredSnapshot.mode);
    setSkipConfirmed(restoredSnapshot.skipConfirmed);
    setSkipNote(restoredSnapshot.skipNote);
    setServiceStatus(restoredSnapshot.serviceStatus);
    setForcedPartialFromRestart(restoredSnapshot.forcedPartialFromRestart);
    setRestartedBeforePartial(restoredSnapshot.restartedBeforePartial);
    setSapShortcutPresent(restoredSnapshot.sapShortcutPresent);
    setSapLogonEntriesStatus(restoredSnapshot.sapLogonEntriesStatus);
    setSapPatchOutcome(restoredSnapshot.sapPatchOutcome);
    setSapPatchDownloaded(restoredSnapshot.sapPatchDownloaded);
    setSapRestartOutcome(restoredSnapshot.sapRestartOutcome);
    setIlinkShortcutPresent(restoredSnapshot.ilinkShortcutPresent);
    setPartialOutcome(restoredSnapshot.partialOutcome);
    setAfterRestartOutcome(restoredSnapshot.afterRestartOutcome);
    setLanLightsOutcome(restoredSnapshot.lanLightsOutcome);
    setTenMinWaitOutcome(restoredSnapshot.tenMinWaitOutcome);
  }, [initialDraft, draftVersion]);

  const activeAnchor = React.useMemo(() => {
    if (outageScope === "total") {
      if (afterRestartOutcome === "still_down") {
        if (lanLightsOutcome === "blinking_ok") return "raise-anchor-10min-wait";
        return "raise-anchor-lan-lights";
      }
      return "raise-anchor-total-outage-restart";
    }
    if (sapLogonEntriesStatus === "dialog_not_opening") {
      return "raise-anchor-sap-check-3-restart";
    }
    if (sapLogonEntriesStatus === "entries_missing") {
      return "raise-anchor-sap-check-3-patch";
    }
    if (sapShortcutPresent === "present") return "raise-anchor-sap-check-2";
    if (failingServices.includes("sap")) return "raise-anchor-sap-check-1";
    if (failingServices.includes("ilink")) return "raise-anchor-ilink-check";
    return "raise-anchor-connectivity-services";
  }, [
    afterRestartOutcome,
    failingServices,
    lanLightsOutcome,
    outageScope,
    sapLogonEntriesStatus,
    sapShortcutPresent,
  ]);

  React.useEffect(() => {
    if (!onDraftChange) return;
    const snapshot: ConnectivityDraftSnapshot = {
      mode,
      skipConfirmed,
      skipNote,
      serviceStatus,
      forcedPartialFromRestart,
      restartedBeforePartial,
      sapShortcutPresent,
      sapLogonEntriesStatus,
      sapPatchOutcome,
      sapPatchDownloaded,
      sapRestartOutcome,
      ilinkShortcutPresent,
      partialOutcome,
      afterRestartOutcome,
      lanLightsOutcome,
      tenMinWaitOutcome,
    };
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastSnapshotJsonRef.current) return;
    lastSnapshotJsonRef.current = serialized;
    onDraftChange(snapshot, activeAnchor);
  }, [
    activeAnchor,
    afterRestartOutcome,
    forcedPartialFromRestart,
    ilinkShortcutPresent,
    lanLightsOutcome,
    mode,
    onDraftChange,
    partialOutcome,
    restartedBeforePartial,
    sapLogonEntriesStatus,
    sapPatchDownloaded,
    sapPatchOutcome,
    sapRestartOutcome,
    sapShortcutPresent,
    serviceStatus,
    skipConfirmed,
    skipNote,
    tenMinWaitOutcome,
  ]);

  const isResolvedByUser =
    mode === "guided" &&
    (partialOutcome === "resolved" ||
      sapPatchOutcome === "resolved" ||
      sapRestartOutcome === "resolved" ||
      afterRestartOutcome === "resolved" ||
      tenMinWaitOutcome === "resolved");

  return (
    <div className="space-y-4 rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-500/15 pb-3.5 dark:border-sky-400/15">
        <div className="max-w-xl">
          <div className="flex items-center gap-2">
            <MonitorCheck className="size-4.5 shrink-0 text-sky-600 dark:text-sky-300" />
            <p className="text-[0.875rem] font-bold text-ink">
              Guided Network &amp; Application Check
            </p>
            <Badge tone="info">Co-operation Solicited</Badge>
          </div>
          <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-soft">
            Your kind co-operation is solicited. Over{" "}
            <strong>50% of connectivity issues</strong> get resolved within
            minutes through these quick checks—saving you from waiting for a
            site visit.
          </p>
        </div>

        <div
          role="group"
          aria-label="Troubleshooting preference"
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
            Request Visit Directly
          </button>
        </div>
      </div>

      {mode === "skip_visit" ? (
        <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 dark:border-amber-400/25 dark:bg-amber-950/30">
          <div className="flex items-start gap-2.5 text-[0.8125rem] leading-relaxed text-ink">
            <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
            <div>
              <p className="font-bold">Direct Support Visit Option</p>
              <p className="mt-0.5 text-ink-soft">
                If you are unable to run the self-checks on your PC right now,
                you can still raise this incident so support can contact or
                visit you.
              </p>
            </div>
          </div>

          <textarea
            rows={2}
            value={skipNote}
            onChange={(e) => setSkipNote(e.target.value)}
            placeholder="Optional note (e.g. desktop not accessible right now / urgent visit needed)..."
            className="w-full rounded-xl border border-line bg-field px-3 py-2 text-[0.8125rem] text-ink outline-none placeholder:text-ink-soft/60 focus:border-primary-500"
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
              I cannot complete the self-checks right now — proceed to raise
              this incident and arrange assistance.
            </span>
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Guided Step 1: Per-service availability checks */}
          <div id="raise-anchor-connectivity-services">
            <p className="text-[0.8125rem] font-bold text-ink">
              1. Go to the Windows PC that has the problem (it may be a different PC
              from the one you are using for this form) — select the items
              which are currently unavailable: <span className="text-red-500">*</span>
            </p>
            <p className="mt-0.5 text-[0.75rem] leading-relaxed text-ink-soft">
              <code>www.dsp.com</code>, <code>SAP</code> &amp; <code>iLink</code>{" "}
              work inside DSP Intranet (<code>10.141.x.x</code>) even without
              Internet. <code>sail.in</code> &amp; <code>Google</code> work only
              when Internet &amp; Windows Proxy are configured.
            </p>

            <div className="mt-3 space-y-2">
              {DAILY_SERVICES.map((svc) => {
                const status = serviceStatus[svc.id];
                const Icon = svc.icon;
                return (
                  <div
                    key={svc.id}
                    className={cn(
                      "flex flex-col gap-2 rounded-xl border bg-white/75 px-3.5 py-2.5 transition sm:flex-row sm:items-center sm:justify-between dark:bg-white/[0.04]",
                      status === "not_open"
                        ? "border-rose-500/45 bg-rose-500/[0.06] dark:border-rose-400/45"
                        : status === "open"
                          ? "border-emerald-500/45 bg-emerald-500/[0.06] dark:border-emerald-400/45"
                          : "border-line"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
                      <div>
                        <span className="text-[0.8125rem] font-bold text-ink">
                          {svc.label}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] text-ink-soft">
                          <span>{svc.hint}</span>
                          {svc.id === "internet" && (
                            <button
                              type="button"
                              onClick={() => setProxyModalOpen(true)}
                              className={PROXY_TRIGGER_CLASS}
                            >
                              Check Windows Proxy
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOneServiceStatus(svc.id, "open")}
                        className={cn(
                          "press cursor-pointer rounded-lg border px-2.5 py-1 text-[0.75rem] font-bold transition",
                          status === "open"
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                            : "border-line bg-white/80 text-ink-soft hover:border-emerald-500/45 hover:text-ink dark:bg-white/[0.05]"
                        )}
                      >
                        Opens
                      </button>
                      <button
                        type="button"
                        onClick={() => setOneServiceStatus(svc.id, "not_open")}
                        className={cn(
                          "press cursor-pointer rounded-lg border px-2.5 py-1 text-[0.75rem] font-bold transition",
                          status === "not_open"
                            ? "border-rose-600 bg-rose-600 text-white shadow-sm"
                            : "border-line bg-white/80 text-ink-soft hover:border-rose-500/45 hover:text-ink dark:bg-white/[0.05]"
                        )}
                      >
                        Does Not Open
                      </button>
                      {svc.optional && (
                        <button
                          type="button"
                          onClick={() =>
                            setOneServiceStatus(svc.id, "not_applicable")
                          }
                          className={cn(
                            "press cursor-pointer rounded-lg border px-2.5 py-1 text-[0.75rem] font-bold transition",
                            status === "not_applicable"
                              ? "border-slate-600 bg-slate-600 text-white shadow-sm dark:border-slate-500 dark:bg-slate-600"
                              : "border-line bg-white/80 text-ink-soft hover:border-slate-500/45 hover:text-ink dark:bg-white/[0.05]"
                          )}
                        >
                          {svc.naLabel}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {failingServices.length > 0 &&
              openServices.length === 0 &&
              hasUnansweredOptional && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/25 bg-white/75 px-3.5 py-2.5 text-[0.75rem] dark:border-sky-400/20 dark:bg-white/[0.03]">
                  <span className="font-medium text-ink-soft">
                    Please select the status of the remaining item(s) above — or
                    if they are not installed / proxy is not set on this PC:
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={markRemainingNotApplicable}
                  >
                    Remaining Not Installed / N/A
                  </Button>
                </div>
              )}

            {allServicesAnswered &&
              failingServices.length === 0 &&
              openServices.length > 0 && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-[0.75rem] text-ink">
                  <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    All available items on your PC are opening. If{" "}
                    <code>Internet (Google / sail.in)</code> should work after
                    setting{" "}
                    <button
                      type="button"
                      onClick={() => setProxyModalOpen(true)}
                      className={PROXY_TRIGGER_CLASS}
                    >
                      Windows Proxy
                    </button>
                    , mark it as <strong>Does Not Open</strong> above.
                  </span>
                </div>
              )}
          </div>

          {/* Partial Branch: Application-Level Checks */}
          {outageScope === "partial" && !isResolvedByUser && (
            <div className="space-y-3 rounded-xl border border-violet-500/30 bg-violet-500/[0.07] p-4 dark:border-violet-400/30 dark:bg-violet-950/30">
              <div className="flex items-start gap-2.5">
                <Wrench className="mt-0.5 size-4.5 shrink-0 text-violet-600 dark:text-violet-300" />
                <div className="text-[0.8125rem] leading-relaxed text-ink">
                  <p className="font-bold">
                    Application-Level Issue Detected (Network Connection is OK)
                  </p>
                  <p className="mt-0.5 text-ink-soft">
                    Because other services open, your physical PC LAN (
                    <code>10.141.x.x</code>) is connected. Physical Network
                    Team visits cannot fix single-app errors—please complete the
                    check(s) below:
                  </p>
                </div>
              </div>

              {forcedPartialFromRestart && openServices.length === 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-2.5 text-[0.75rem] font-medium text-ink">
                  <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
                  <span>
                    After your PC restart, please click <strong>Opens</strong> in
                    Step 1 above on whichever item(s) started working so only
                    the still-failing app(s) are included below.
                  </span>
                </div>
              )}

              {(failingServices.includes("dsp_com") ||
                failingServices.includes("internet")) && (
                <ul className="list-disc space-y-1.5 pl-6 text-[0.75rem] leading-relaxed text-ink/90">
                  {failingServices.includes("dsp_com") && (
                    <li>
                      <strong>www.dsp.com:</strong> Hard-refresh with{" "}
                      <code>Ctrl + F5</code>, try another browser, and confirm{" "}
                      <button
                        type="button"
                        onClick={() => setProxyModalOpen(true)}
                        className={PROXY_TRIGGER_CLASS}
                      >
                        Windows Proxy
                      </button>{" "}
                      bypass includes{" "}
                      <code>10.*;128.*;www.dsp.com;*.saildsp.co.*</code>.
                    </li>
                  )}
                  {failingServices.includes("internet") && (
                    <li>
                      <strong>Internet (Google / sail.in):</strong> Check{" "}
                      <button
                        type="button"
                        onClick={() => setProxyModalOpen(true)}
                        className={PROXY_TRIGGER_CLASS}
                      >
                        Windows Proxy
                      </button>{" "}
                      settings (<code>proxydc.saildsp.co.in</code>, port{" "}
                      <code>3128</code>) and bypass{" "}
                      <code>10.*;128.*;www.dsp.com;*.saildsp.co.*</code>, or try
                      another browser.
                    </li>
                  )}
                </ul>
              )}

              {(failingServices.includes("dsp_com") ||
                failingServices.includes("internet")) && (
                <ResumeHint variant="keep-open" />
              )}

              <SapIlinkClientChecks
                showSap={failingServices.includes("sap")}
                showIlink={failingServices.includes("ilink")}
                sapShortcutPresent={sapShortcutPresent}
                sapLogonEntriesStatus={sapLogonEntriesStatus}
                sapPatchOutcome={sapPatchOutcome}
                sapPatchDownloading={sapPatchDownloading}
                sapPatchDownloaded={sapPatchDownloaded}
                sapPatchError={sapPatchError}
                sapRestartOutcome={sapRestartOutcome}
                ilinkShortcutPresent={ilinkShortcutPresent}
                onSelectSapShortcut={(val) => {
                  setSapShortcutPresent(val);
                  if (val === "missing") {
                    setSapLogonEntriesStatus("");
                    setSapPatchOutcome("");
                    setSapRestartOutcome("");
                  }
                  setPartialOutcome("");
                }}
                onSelectSapLogonStatus={(val) => {
                  setSapLogonEntriesStatus(val);
                  setSapPatchOutcome("");
                  setSapRestartOutcome("");
                  setPartialOutcome("");
                }}
                onDownloadSapLifeline={handleDownloadSapLifeline}
                onSelectSapPatchOutcome={(val) => {
                  setSapPatchOutcome(val);
                  if (val === "resolved") {
                    if (!hasActionableNonSapFirstAid) {
                      setPartialOutcome("resolved");
                    }
                  } else if (
                    !hasActionableNonSapFirstAid &&
                    ilinkSubCheckComplete &&
                    (!forcedPartialFromRestart || openServices.length > 0)
                  ) {
                    setPartialOutcome("proceed");
                  }
                }}
                onSelectSapRestartOutcome={(val) => {
                  setSapRestartOutcome(val);
                  if (val === "resolved") {
                    if (!hasActionableNonSapFirstAid) {
                      setPartialOutcome("resolved");
                    }
                  } else if (
                    !hasActionableNonSapFirstAid &&
                    ilinkSubCheckComplete &&
                    (!forcedPartialFromRestart || openServices.length > 0)
                  ) {
                    setPartialOutcome("proceed");
                  }
                }}
                onSelectIlinkShortcut={(val) => setIlinkShortcutPresent(val)}
              />

              {recommendedTypeName && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-[0.75rem]">
                  <span className="font-semibold text-ink">
                    Suggested Incident Type based on your check:{" "}
                    <strong>{recommendedTypeName}</strong>
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => onSwitchIncidentType(recommendedTypeName)}
                  >
                    Switch Type to {recommendedTypeName}
                  </Button>
                </div>
              )}

              {hasActionableNonSapFirstAid ? (
                <div>
                  <p className="text-[0.75rem] font-bold text-ink">
                    Did these first-aid checks solve the issue?
                  </p>
                  {!partialSubChecksReady && (
                    <p className="mt-0.5 text-[0.75rem] font-medium text-amber-700 dark:text-amber-300">
                      Please answer the SAP / iLink check question(s) above
                      before proceeding.
                    </p>
                  )}
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPartialOutcome("resolved")}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                        partialOutcome === "resolved"
                          ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      Yes — Issue Fixed!
                    </button>
                    <button
                      type="button"
                      disabled={!partialSubChecksReady}
                      onClick={() => setPartialOutcome("proceed")}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition disabled:cursor-not-allowed disabled:opacity-45",
                        partialOutcome === "proceed"
                          ? "border-primary-500/55 bg-primary-500/15 text-ink ring-1 ring-primary-500/25"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      No, still failing — Proceed to raise incident
                    </button>
                  </div>
                </div>
              ) : (
                !(
                  failingServices.includes("sap") &&
                  sapShortcutPresent === "present" &&
                  (sapLogonEntriesStatus === "entries_missing" ||
                    sapLogonEntriesStatus === "dialog_not_opening")
                ) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {!partialSubChecksReady ? (
                      <p className="text-[0.75rem] font-medium text-amber-700 dark:text-amber-300">
                        Please answer the check question(s) above before
                        proceeding.
                      </p>
                    ) : (
                      <span className="text-[0.75rem] font-medium text-ink-soft">
                        Ready to carry these findings to Step 2.
                      </span>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={!partialSubChecksReady}
                      onClick={() => setPartialOutcome("proceed")}
                      className="gap-1.5"
                    >
                      Proceed to Raise Incident
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                )
              )}
            </div>
          )}

          {/* Total Outage Branch: Step 2 (Restart + 30s) -> Step 3 (LAN Port Lights) -> Step 4 (10 Min Wait) */}
          {outageScope === "total" && !isResolvedByUser && (
            <div className="space-y-4">
              <div
                id="raise-anchor-total-outage-restart"
                className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4 dark:border-amber-400/25 dark:bg-amber-950/25"
              >
                <div className="flex items-start gap-2.5">
                  <RefreshCw className="mt-0.5 size-4.5 shrink-0 text-amber-600 dark:text-amber-300" />
                  <div className="text-[0.8125rem] leading-relaxed text-ink">
                    <p className="font-bold">
                      2. Restart That PC &amp; Wait 30 Seconds (~50% Resolve Here)
                    </p>
                    <p className="mt-0.5 text-ink-soft">
                      Windows LAN cards occasionally hang and clear automatically
                      on reboot. Please{" "}
                      <strong>restart that Windows PC now</strong>, wait{" "}
                      <strong>30 seconds</strong> after the desktop appears, and
                      check{" "}
                      <strong>
                        {failingLabels.length > 0
                          ? failingLabels.join(", ")
                          : "www.dsp.com"}
                      </strong>{" "}
                      one by one.
                    </p>
                  </div>
                </div>

                <ResumeHint />

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setAfterRestartOutcome("resolved")}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      afterRestartOutcome === "resolved"
                        ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    Fixed — All Open Now
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAfterRestartOutcome("partial");
                      setRestartedBeforePartial(true);
                      setForcedPartialFromRestart(true);
                      setLanLightsOutcome("");
                      setTenMinWaitOutcome("");
                    }}
                    className="press cursor-pointer rounded-xl border border-line bg-white/80 px-3 py-2 text-left text-[0.75rem] font-bold text-ink-soft transition hover:text-ink dark:bg-white/[0.04]"
                  >
                    Some Open — Only 1 App Fails
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAfterRestartOutcome("still_down");
                      setRestartedBeforePartial(false);
                    }}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      afterRestartOutcome === "still_down"
                        ? "border-rose-500/55 bg-rose-500/12 text-ink ring-1 ring-rose-500/25"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                    )}
                  >
                    Still Down — Nothing Opens
                  </button>
                </div>
              </div>

              {afterRestartOutcome === "still_down" && (
                <div id="raise-anchor-lan-lights" className="space-y-3">
                  <LanPortVisual />

                  <div className="rounded-xl border border-sky-500/25 bg-white/75 p-4 dark:border-sky-400/25 dark:bg-white/[0.03]">
                    <p className="text-[0.8125rem] font-bold text-ink">
                      3. Check the Two Small Round Lights on the LAN Port of That PC
                    </p>
                    <p className="mt-0.5 text-[0.75rem] text-ink-soft">
                      Look at the LAN port behind the CPU of that PC and match with the
                      picture above. (Most DSP PCs have only 1 LAN port; only if
                      your PC is one of the very few with 2 LAN cards, switch
                      the cable to the other port and recheck.)
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => {
                          setLanLightsOutcome("off");
                          setTenMinWaitOutcome("");
                        }}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition",
                          lanLightsOutcome === "off"
                            ? "border-rose-500/55 bg-rose-500/12 text-ink ring-1 ring-rose-500/25"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                        )}
                      >
                        <span className="block text-[0.8125rem] font-bold text-ink">
                          Lights NOT Glowing / Dead
                        </span>
                        <span className="block text-[0.7rem] text-ink-soft">
                          The fixed light or the blinking light is missing (even
                          after reseating cable)
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLanLightsOutcome("blinking_ok")}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition",
                          lanLightsOutcome === "blinking_ok"
                            ? "border-emerald-500/55 bg-emerald-500/12 text-ink ring-1 ring-emerald-500/25"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                        )}
                      >
                        <span className="block text-[0.8125rem] font-bold text-ink">
                          Both Lights Glowing Properly
                        </span>
                        <span className="block text-[0.7rem] text-ink-soft">
                          One light is fixed steady AND the other is blinking (usually Amber/Orange blinks, Green fixed)
                        </span>
                      </button>
                    </div>

                    {lanLightsOutcome === "off" && (
                      <div className="mt-3 space-y-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-[0.75rem] text-ink">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                          <p>
                            <strong>Physical Link Fault Confirmed:</strong>{" "}
                            Without the LAN port LEDs after restart, this will
                            be routed to the{" "}
                            <strong>Network Team (Vendor)</strong> for physical
                            port/cable inspection. You can continue below.
                          </p>
                        </div>
                        {recommendedTypeName && (
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-500/25 pt-2">
                            <span className="font-semibold">
                              For total LAN loss, select Incident Type{" "}
                              <strong>{recommendedTypeName}</strong>:
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              onClick={() =>
                                onSwitchIncidentType(recommendedTypeName)
                              }
                            >
                              Switch Type to {recommendedTypeName}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {afterRestartOutcome === "still_down" &&
                lanLightsOutcome === "blinking_ok" && (
                  <div
                    id="raise-anchor-10min-wait"
                    className="space-y-3 rounded-xl border border-amber-500/35 bg-amber-500/[0.08] p-4 dark:border-amber-400/30 dark:bg-amber-950/30"
                  >
                    <div className="flex items-start gap-2.5">
                      <Clock className="mt-0.5 size-4.5 shrink-0 text-amber-600 dark:text-amber-300" />
                      <div className="text-[0.8125rem] leading-relaxed text-ink">
                        <p className="font-bold">
                          4. Physical Link Healthy — Wait 10 Minutes &amp;
                          Restart Again
                        </p>
                        <p className="mt-0.5 text-ink-soft">
                          One fixed light + one blinking light confirms your LAN port is
                          receiving signal cleanly. In most such cases,{" "}
                          <code>10.141.x.x</code> connectivity restores within{" "}
                          <strong>10 minutes</strong> after one more PC restart.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-sky-500/25 bg-white/75 px-3 py-2 text-[0.75rem] text-ink dark:border-sky-400/20 dark:bg-white/[0.04]">
                      <PhoneCall className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
                      <span>
                        If connectivity does not return after waiting 10 minutes
                        &amp; restarting, you can call the{" "}
                        <strong>C&amp;IT Console (PAX: 42046)</strong> or raise
                        this ticket below for the Network Team.
                      </span>
                    </div>

                    <ResumeHint />

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setTenMinWaitOutcome("resolved")}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3 py-2.5 text-left text-[0.75rem] font-bold transition",
                          tenMinWaitOutcome === "resolved"
                            ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                        )}
                      >
                        Restored after 10 min wait &amp; restart!
                      </button>
                      <button
                        type="button"
                        onClick={() => setTenMinWaitOutcome("still_down")}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3 py-2.5 text-left text-[0.75rem] font-bold transition",
                          tenMinWaitOutcome === "still_down"
                            ? "border-primary-500/55 bg-primary-500/15 text-ink ring-1 ring-primary-500/25"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
                        )}
                      >
                        Still down after 10 min — Forward to Network Team
                      </button>
                    </div>

                    {tenMinWaitOutcome === "still_down" &&
                      recommendedTypeName && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-[0.75rem]">
                          <span className="font-semibold text-ink">
                            Total PC network outage is classified as{" "}
                            <strong>{recommendedTypeName}</strong>:
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            onClick={() =>
                              onSwitchIncidentType(recommendedTypeName)
                            }
                          >
                            Switch Type to {recommendedTypeName}
                          </Button>
                        </div>
                      )}
                  </div>
                )}
            </div>
          )}

          {isResolvedByUser && (
            <div className="space-y-3 rounded-xl border border-emerald-500/40 bg-emerald-500/12 p-4 dark:border-emerald-400/35 dark:bg-emerald-950/40">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
                <div>
                  <p className="text-[0.875rem] font-bold text-ink">
                    Great! Your connectivity is back up
                  </p>
                  <p className="mt-0.5 text-[0.75rem] leading-relaxed text-ink-soft">
                    Thank you for your co-operation. Since your issue was
                    resolved during troubleshooting, you do not need to submit
                    an incident.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onResetForm}
                  className="gap-1.5"
                >
                  <RotateCcw className="size-3.5" />
                  Clear &amp; Reset Form
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setPartialOutcome("");
                    setSapPatchOutcome("");
                    setSapRestartOutcome("");
                    setAfterRestartOutcome("");
                    setTenMinWaitOutcome("");
                  }}
                  className="cursor-pointer px-2 py-1 text-[0.75rem] font-semibold text-ink-soft underline hover:text-ink"
                >
                  Wait — It stopped working again
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {mode === "guided" &&
        !isResolvedByUser &&
        !(
          (outageScope === "partial" &&
            partialOutcome === "proceed" &&
            partialSubChecksReady) ||
          (outageScope === "total" &&
            afterRestartOutcome === "still_down" &&
            (lanLightsOutcome === "off" ||
              (lanLightsOutcome === "blinking_ok" &&
                tenMinWaitOutcome === "still_down")))
        ) && (
          <div className="flex items-center gap-2 rounded-xl border border-sky-500/20 bg-white/60 px-3 py-2 text-[0.75rem] text-ink-soft dark:border-sky-400/15 dark:bg-white/[0.03]">
            <ShieldAlert className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
            <span>
              Complete the quick check above to unlock Step 2 — or choose{" "}
              <strong>Request Visit Directly</strong> above if you cannot run
              checks now.
            </span>
          </div>
        )}

      <WindowsProxyGuideModal
        open={proxyModalOpen}
        onOpenChange={setProxyModalOpen}
      />
    </div>
  );
}
