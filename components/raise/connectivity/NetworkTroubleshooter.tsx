"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  Info,
  MonitorCheck,
  PhoneCall,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Wrench,
} from "lucide-react";
import { Badge, Button, Textarea } from "@/components/ui";
import { OutcomeGroup, ResolvedExitCard } from "@/components/raise/outcome";
import { LanPortVisual } from "@/components/raise/connectivity/LanPortVisual";
import { ChromeHistoryGuideModal, WindowsProxyGuideModal } from "@/components/raise/guide/lazyGuides";
import { PROXY_TRIGGER_CLASS, ServiceChecks } from "@/components/raise/connectivity/ServiceChecks";
import { INITIAL_SERVICE_STATUS, SERVICES, notApplicableParts, type ServiceId, type ServiceStatus } from "@/lib/connectivity-services";
import { SapIlinkClientChecks } from "@/components/raise/connectivity/SapIlinkClientChecks";
import { StepCard } from "@/components/raise/shared/StepCard";
import { DspPagesCheck } from "@/components/raise/connectivity/DspPagesCheck";
import { pagesAnchor, pagesConclusion, pagesLogLines, pagesQuestionShown, pagesReady, pagesResolved, type PagesAnswer, type PagesOutcome } from "@/lib/dsp-pages";
import { readGuidesSeen, useGuideProgress } from "@/components/raise/shared/useGuideProgress";
import { PcStartQuestion, PcStartResult } from "@/components/raise/connectivity/PcStartQuestion";
import { isPhoneCall, noWayOut } from "@/lib/phone-call";
import { pcNotStartingResult, pcStartLine, type PcStartAnswer } from "@/lib/pc-start";
import { NetworkPathKnowledge } from "@/components/raise/connectivity/NetworkPathKnowledge";
import { ModemQuestion, MrsPaxChips, SwitchPowerQuestion } from "@/components/raise/connectivity/PowerQuestions";
import { useEtlPax, useMrsPax } from "@/components/raise/connectivity/useMrsPax";
import { modemLine, switchPowerCutAdvice, switchPowerCutResult, switchPowerLine, type ModemAnswer, type PowerAnswer } from "@/lib/connectivity-power";
import { ResumeAssurance } from "@/components/raise/resume/ResumeAssurance";
import { ResumeHint } from "@/components/raise/resume/ResumeHint";
import { isConnectivityIncidentType } from "@/components/raise/constants";
import type {
  ConnectivityDraftSnapshot,
  ConnectivityTriageState,
} from "@/components/raise/types";
import { cn } from "dsp-shared/cn";
import type { IncidentTypeDTO } from "@/lib/types";

export { isConnectivityIncidentType, type ConnectivityTriageState };

// The four services (lib/connectivity-services.ts) and their rows (ServiceChecks.tsx) are shared with the CCTV self-check.
const DAILY_SERVICES = SERVICES;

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
  /** An admin raising for somebody else, on their phone call: who the caller is ("MILAN MANDAL (CISF)", or the employee's name; "" until known). `undefined` = not raised for another person. I use it to word the questions for the admin to ask. */
  onBehalfOf?: string;
  /** The person raising is an admin or sup-admin: I do not offer "Request Visit Directly" (lib/phone-call.ts). */
  isAdmin?: boolean;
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
  onBehalfOf,
  isAdmin = false,
}: NetworkTroubleshooterProps) {
  const forCaller = isPhoneCall(onBehalfOf);
  const bound = noWayOut(isAdmin);
  const [mode, setMode] = React.useState<"guided" | "skip_visit">("guided");
  const [skipConfirmed, setSkipConfirmed] = React.useState(false);
  const [skipNote, setSkipNote] = React.useState("");
  const [proxyModalOpen, setProxyModalOpen] = React.useState(false);

  // Question 1 (lib/pc-start.ts): does that PC start properly? Everything else is asked only when it does.
  const [pcStart, setPcStart] = React.useState<PcStartAnswer>("");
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

  // The last question when every item opens (lib/dsp-pages.ts): is a specific page of dsp.com not opening?
  const [pagesAnswer, setPagesAnswer] = React.useState<PagesAnswer>("");
  const [pagesOutcome, setPagesOutcome] = React.useState<PagesOutcome>("");
  const [pagesDownloaded, setPagesDownloaded] = React.useState(false);
  const [historyGuideOpen, setHistoryGuideOpen] = React.useState(false);
  const guides = useGuideProgress();
  const { seen: guidesSeen, restore: restoreGuides } = guides;

  const [partialOutcome, setPartialOutcome] = React.useState<
    "" | "resolved" | "proceed"
  >("");
  const [afterRestartOutcome, setAfterRestartOutcome] = React.useState<
    "" | "resolved" | "partial" | "still_down"
  >("");
  const [lanLightsOutcome, setLanLightsOutcome] = React.useState<
    "" | "off" | "blinking_ok"
  >("");
  // My one way to answer "what do the two lights show?": the picture's two buttons and the two answer boxes below it both call this, so they always agree.
  const chooseLanLights = (next: "off" | "blinking_ok") => {
    setLanLightsOutcome(next);
    if (next === "off") setTenMinWaitOutcome("");
    setSwitchPower("");
  };
  const [tenMinWaitOutcome, setTenMinWaitOutcome] = React.useState<
    "" | "resolved" | "still_down"
  >("");
  // The two power checks of a total outage (lib/connectivity-power.ts): a modem that hangs, and no power at the network switch's place.
  const [modemOutcome, setModemOutcome] = React.useState<ModemAnswer>("");
  const [switchPower, setSwitchPower] = React.useState<PowerAnswer>("");
  const mrsPax = useMrsPax(switchPower === "cut");
  // ETL's PAX numbers, read only when the PC does not start
  const etlPax = useEtlPax(pcStart === "broken");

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
    setModemOutcome("");
    setSwitchPower("");
    setPagesAnswer("");
    setPagesOutcome("");
    setPagesDownloaded(false);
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
  const pagesShown = pagesQuestionShown({
    pcStarts: pcStart === "ok",
    allAnswered: allServicesAnswered,
    failing: failingServices.length,
    open: openServices.length,
  });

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
    // a total outage is a Network matter once the power is ruled out (no power at the switch is MRS's to put right, not a network fault)
    if (
      outageScope === "total" &&
      ((lanLightsOutcome === "off" && (switchPower === "on" || switchPower === "unknown")) ||
        tenMinWaitOutcome === "still_down")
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
    switchPower,
    tenMinWaitOutcome,
  ]);

  // after the PC restart the modem is asked; the LAN lights follow only when the modem is no cure
  const modemDone = modemOutcome === "none" || modemOutcome === "not_fixed";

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
    } else if (pcStart === "broken") {
      // the PC does not start: not a network matter; the log goes to the administrator, who refers it to ETL
      nextState = {
        isReadyToProceed: true,
        resolvedByUser: false,
        summaryLines: [
          "=== Guided Connectivity Self-Check (Sequential Log) ===",
          `1. ${pcStartLine("that PC", "broken")}`,
          pcNotStartingResult(etlPax),
        ],
      };
    } else if (pcStart !== "ok") {
      // the first question is not answered yet: nothing else is shown, nothing is ready
    } else if (
      partialOutcome === "resolved" ||
      sapPatchOutcome === "resolved" ||
      sapRestartOutcome === "resolved" ||
      afterRestartOutcome === "resolved" ||
      modemOutcome === "fixed" ||
      tenMinWaitOutcome === "resolved" ||
      (pagesShown && pagesResolved(pagesAnswer, pagesOutcome))
    ) {
      nextState = {
        isReadyToProceed: false,
        resolvedByUser: true,
        summaryLines: [],
      };
    } else if (pagesShown && pagesReady(pagesAnswer, pagesOutcome)) {
      // every item opens; the last question was answered (lib/dsp-pages.ts)
      const naParts = notApplicableParts(notApplicableServices.map((s) => s.id));
      const steps = [
        pcStartLine("that PC", "ok"),
        `PC Services Checked: Opens: ${openServices.map((s) => s.label).join(", ")}${naParts.map((part) => ` | ${part}`).join("")}`,
        ...pagesLogLines(pagesAnswer, pagesOutcome, pagesDownloaded),
        pagesConclusion(pagesAnswer),
      ];
      nextState = {
        isReadyToProceed: true,
        resolvedByUser: false,
        summaryLines: ["=== Guided Connectivity Self-Check (Sequential Log) ===", ...steps.map((line, i) => `${i + 1}. ${line}`)],
      };
    } else if (
      outageScope === "partial" &&
      partialOutcome === "proceed" &&
      partialSubChecksReady
    ) {
      const openLabels = openServices.map((s) => s.label);
      const naParts = notApplicableParts(notApplicableServices.map((s) => s.id));
      const sequentialSteps: string[] = [
        "=== Guided Connectivity Self-Check (Sequential Log) ===",
      ];
      let stepNum = 1;
      sequentialSteps.push(`${stepNum++}. ${pcStartLine("that PC", "ok")}`);
      sequentialSteps.push(
        `${stepNum++}. PC Services Checked: Does Not Open: ${failingLabels.join(", ")}${openLabels.length > 0 ? ` | Opens: ${openLabels.join(", ")}` : ""}${naParts.map((part) => ` | ${part}`).join("")}`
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
              `${stepNum++}. SAPLIFELINE Patch Check: Offered SAPLIFELINE patch download (downloaded: ${sapPatchDownloaded ? "Yes" : "No"}) — user confirmed options/SAP sign-in still fail.`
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
    } else if (outageScope === "total" && afterRestartOutcome === "still_down" && modemDone) {
      const naParts = notApplicableParts(notApplicableServices.map((s) => s.id));
      const steps: string[] = [
        pcStartLine("that PC", "ok"),
        `PC Services Checked: Does Not Open: ${failingLabels.join(", ")}${naParts.map((part) => ` | ${part}`).join("")}`,
        "PC Restart & 30s Wait: Performed — no service restored after reboot.",
        modemLine(modemOutcome as Exclude<ModemAnswer, "">, "network"),
      ];
      const log = (result?: string) => [
        "=== Guided Connectivity Self-Check (Sequential Log) ===",
        ...steps.map((line, i) => `${i + 1}. ${line}`),
        ...(result ? [result] : []),
      ];
      if (lanLightsOutcome === "off" && switchPower !== "") {
        steps.push("Rear LAN Port LEDs: OFF / not glowing (no link signal reaches the PC).");
        steps.push(switchPowerLine("this PC's area", switchPower));
        nextState = {
          isReadyToProceed: true,
          resolvedByUser: false,
          summaryLines: log(
            switchPower === "cut"
              ? switchPowerCutResult("this PC's area", mrsPax)
              : "RESULT: Physical link issue (LAN port LEDs off, the switch's place has power or it is not known) — forward to Network Team."
          ),
        };
      } else if (
        lanLightsOutcome === "blinking_ok" &&
        tenMinWaitOutcome === "still_down"
      ) {
        steps.push("Rear LAN Port LEDs: Confirmed one light fixed and the other blinking (usually Amber blinking, Green fixed) - glowing properly.");
        steps.push("10-Min Wait & Second Restart: Performed — still offline (C&IT Console PAX 42046 notified; forward to Network Team).");
        nextState = {
          isReadyToProceed: true,
          resolvedByUser: false,
          summaryLines: log(),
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
    modemDone,
    etlPax,
    modemOutcome,
    mode,
    mrsPax,
    notApplicableServices,
    onStateChange,
    openServices,
    outageScope,
    pagesAnswer,
    pagesDownloaded,
    pagesOutcome,
    pagesShown,
    partialOutcome,
    partialSubChecksReady,
    pcStart,
    restartedBeforePartial,
    sapLogonEntriesStatus,
    sapPatchDownloaded,
    sapPatchOutcome,
    sapRestartOutcome,
    sapShortcutPresent,
    skipConfirmed,
    skipNote,
    switchPower,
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
      modemOutcome: initialDraft.modemOutcome ?? "",
      switchPower: initialDraft.switchPower ?? "",
      pagesAnswer: initialDraft.pagesAnswer ?? "",
      pagesOutcome: initialDraft.pagesOutcome ?? "",
      pagesDownloaded: Boolean(initialDraft.pagesDownloaded),
      guidesSeen: readGuidesSeen(initialDraft.guidesSeen),
      // a draft saved before the question existed has no answer; one whose items were already tried is read as "the PC starts"
      pcStart: initialDraft.pcStart ?? (Object.values(initialDraft.serviceStatus ?? {}).some((v) => v !== "") ? "ok" : ""),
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
    setModemOutcome(restoredSnapshot.modemOutcome ?? "");
    setSwitchPower(restoredSnapshot.switchPower ?? "");
    setPcStart(restoredSnapshot.pcStart ?? "");
    setPagesAnswer(restoredSnapshot.pagesAnswer ?? "");
    setPagesOutcome(restoredSnapshot.pagesOutcome ?? "");
    setPagesDownloaded(Boolean(restoredSnapshot.pagesDownloaded));
    restoreGuides(restoredSnapshot.guidesSeen);
  }, [initialDraft, draftVersion, restoreGuides]);

  // An admin raising for a caller has no way out of the check, so I put a saved "Request Visit Directly" back to the check.
  React.useEffect(() => {
    if (bound && mode === "skip_visit") setMode("guided");
  }, [bound, mode]);

  const activeAnchor = React.useMemo(() => {
    if (pcStart !== "ok") return "raise-anchor-pc-start";
    if (outageScope === "total") {
      if (afterRestartOutcome === "still_down") {
        if (!modemDone) return "raise-anchor-modem-check";
        if (lanLightsOutcome === "blinking_ok") return "raise-anchor-10min-wait";
        if (lanLightsOutcome === "off") return "raise-anchor-switch-power";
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
    if (pagesShown) return pagesAnchor(pagesAnswer, { historySeen: guidesSeen.history, proxySeen: guidesSeen.proxy, downloaded: pagesDownloaded });
    return "raise-anchor-connectivity-services";
  }, [
    afterRestartOutcome,
    failingServices,
    lanLightsOutcome,
    guidesSeen,
    modemDone,
    outageScope,
    pagesAnswer,
    pagesDownloaded,
    pagesShown,
    pcStart,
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
      modemOutcome,
      switchPower,
      pcStart,
      pagesAnswer,
      pagesOutcome,
      pagesDownloaded,
      guidesSeen,
    };
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastSnapshotJsonRef.current) return;
    lastSnapshotJsonRef.current = serialized;
    onDraftChange(snapshot, activeAnchor);
  }, [
    activeAnchor,
    afterRestartOutcome,
    forcedPartialFromRestart,
    guidesSeen,
    ilinkShortcutPresent,
    lanLightsOutcome,
    mode,
    modemOutcome,
    onDraftChange,
    pagesAnswer,
    pagesDownloaded,
    pagesOutcome,
    partialOutcome,
    pcStart,
    restartedBeforePartial,
    sapLogonEntriesStatus,
    sapPatchDownloaded,
    sapPatchOutcome,
    sapRestartOutcome,
    sapShortcutPresent,
    serviceStatus,
    skipConfirmed,
    skipNote,
    switchPower,
    tenMinWaitOutcome,
  ]);

  const isResolvedByUser =
    mode === "guided" &&
    (partialOutcome === "resolved" ||
      sapPatchOutcome === "resolved" ||
      sapRestartOutcome === "resolved" ||
      afterRestartOutcome === "resolved" ||
      modemOutcome === "fixed" ||
      tenMinWaitOutcome === "resolved" ||
      (pagesShown && pagesResolved(pagesAnswer, pagesOutcome)));

  return (
    <div className="space-y-4 rounded-2xl border border-sky-500/25 bg-sky-500/6 p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-500/15 pb-3.5 dark:border-sky-400/15">
        <div className="max-w-xl">
          <div className="flex items-center gap-2">
            <MonitorCheck className="size-4.5 shrink-0 text-sky-600 dark:text-sky-300" />
            <p className="text-[0.875rem] font-bold text-ink">
              Guided Network &amp; Application Check
            </p>
            <Badge tone="info">{forCaller ? "Raising for a caller" : "Co-operation Solicited"}</Badge>
          </div>
          {forCaller ? (
            <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-soft">
              You are raising this for{onBehalfOf ? <> <strong>{onBehalfOf}</strong></> : " the caller"}, who is on the line. Ask the caller to do each check below on the PC that has the problem, and answer for them. The checks tell us the right type of incident, and they are written into it.
            </p>
          ) : (
            <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-soft">
              Your kind co-operation is solicited. Over{" "}
              <strong>50% of connectivity issues</strong> get resolved within
              minutes through these quick checks—saving you from waiting for a
              site visit.
            </p>
          )}
        </div>

        {!bound && (
        <div
          role="group"
          aria-label="Troubleshooting preference"
          className={cn("inline-grid rounded-full border border-sky-500/20 bg-white/75 p-1 dark:border-sky-400/20 dark:bg-white/4", "grid-cols-2")}
        >
          <button
            type="button"
            onClick={() => setMode("guided")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.75rem] font-bold transition",
              mode === "guided"
                ? "bg-linear-to-r from-primary-500 to-primary-700 text-white shadow-sm"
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
                ? "bg-linear-to-r from-amber-500 to-orange-600 text-white shadow-sm"
                : "text-ink-soft hover:text-ink"
            )}
          >
            <UserCheck className="size-3.5" />
            Request Visit Directly
          </button>
        </div>
        )}
      </div>

      {mode === "skip_visit" ? (
        <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/7 p-4 dark:border-amber-400/25 dark:bg-amber-950/30">
          <div className="flex items-start gap-2.5 text-[0.8125rem] leading-relaxed text-ink">
            <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
            <div>
              <p className="font-bold">Direct Support Visit Option</p>
              <p className="mt-0.5 text-ink-soft">
                If you cannot do these checks on your PC now, you can still
                raise the complaint. The support team will call you or come to
                you.
              </p>
            </div>
          </div>

          <Textarea
            rows={2}
            value={skipNote}
            onChange={(e) => setSkipNote(e.target.value)}
            placeholder="Write here if you want (for example: I cannot use my PC now, please come to my seat)..."
            aria-label="Optional note"
            />

          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition",
              skipConfirmed
                ? "border-emerald-500/45 bg-emerald-500/10 text-ink dark:border-emerald-400/45"
                : "border-line bg-white/75 text-ink/90 hover:border-amber-500/45 dark:bg-white/4"
            )}
          >
            <input
              type="checkbox"
              checked={skipConfirmed}
              onChange={(e) => setSkipConfirmed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-amber-600"
            />
            <span className="text-[0.8125rem] font-semibold leading-snug">
              I cannot do these checks now. Please raise this complaint and
              send help.
            </span>
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          {/* only an admin or sup-admin sees this knowledge button (lib/network-path-knowledge.ts): a standard user never does */}
          {isAdmin && <NetworkPathKnowledge />}
          {/* Guided Step 1: does that PC start properly? (lib/pc-start.ts) A PC without its desktop is hardware / Windows, ETL's work, not the network's. */}
          <PcStartQuestion
            id="raise-anchor-pc-start"
            number={1}
            lead={forCaller ? "Ask the caller to go to the Windows PC that has the problem and to answer from that PC." : "Go to the Windows PC that has the problem (it may be a different PC from the one you are using for this form)."}
            value={pcStart}
            onChange={(next) => setPcStart((cur) => (cur === next ? "" : next))}
          />

          {pcStart === "broken" && <PcStartResult id="raise-anchor-pc-not-starting" pax={etlPax} />}

          {pcStart === "ok" && (
          <>
          {/* Guided Step 2: Per-service availability checks */}
          <StepCard
            id="raise-anchor-connectivity-services"
            number={2}
            title={<>On that PC, select the items which are currently unavailable:{" "}<span className="text-red-500">*</span></>}
            note={<>
              <code>www.dsp.com</code>, <code>SAP</code> &amp; <code>iLink</code>{" "}
              work inside DSP Intranet (<code>10.141.x.x</code>) even without
              Internet. <code>sail.in</code> &amp; <code>Google</code> work only
              when Internet &amp; Windows Proxy are configured.
            </>}
          >
            <ServiceChecks
              statuses={serviceStatus}
              onSet={setOneServiceStatus}
              onMarkRemainingNotApplicable={markRemainingNotApplicable}
              onOpenProxyGuide={() => setProxyModalOpen(true)}
              proxyButtonElsewhere={outageScope === "partial" && !isResolvedByUser && failingServices.includes("internet")}
            />
          </StepCard>

          {/* Every item opens: is a specific page of dsp.com not opening? (lib/dsp-pages.ts) */}
          {pagesShown && (
            <DspPagesCheck
              answer={pagesAnswer}
              onAnswer={(next) => {
                setPagesAnswer(next);
                setPagesOutcome("");
                setPagesDownloaded(false);
                guides.reset();
              }}
              outcome={pagesOutcome}
              onOutcome={setPagesOutcome}
              onDownloaded={() => setPagesDownloaded(true)}
              onOpenProxyGuide={() => setProxyModalOpen(true)}
              onOpenHistoryGuide={() => setHistoryGuideOpen(true)}
              historyDone={guidesSeen.history}
              proxyDone={guidesSeen.proxy}
              downloaded={pagesDownloaded}
            />
          )}

          {/* Partial Branch: Application-Level Checks */}
          {outageScope === "partial" && !isResolvedByUser && (
            <div className="space-y-3 rounded-xl border border-violet-500/30 bg-violet-500/7 p-4 dark:border-violet-400/30 dark:bg-violet-950/30">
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
                    Step 2 above on whichever item(s) started working so only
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
                  <OutcomeGroup value={partialOutcome} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPartialOutcome("resolved")}
                      className={cn(
                        "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                        partialOutcome === "resolved"
                          ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4"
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
                          : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4"
                      )}
                    >
                      No, still failing — Proceed to raise incident
                    </button>
                  </OutcomeGroup>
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

          {/* Total Outage Branch: Step 3 (Restart + 30s) -> Step 4 (Modem) -> Step 5 (LAN Port Lights) -> Step 6 (power at the switch's place when the lights are dead, or the 10 Min Wait when they glow) */}
          {outageScope === "total" && !isResolvedByUser && (
            <div className="space-y-4">
              <StepCard
                id="raise-anchor-total-outage-restart"
                number={3}
                title="Restart That PC & Wait 30 Seconds (~50% Resolve Here)"
                note={<>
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
                </>}
              >
                <ResumeHint />

                <OutcomeGroup value={afterRestartOutcome} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      setAfterRestartOutcome("resolved");
                      setModemOutcome("");
                      setSwitchPower("");
                    }}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      afterRestartOutcome === "resolved"
                        ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4"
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
                      setModemOutcome("");
                      setSwitchPower("");
                    }}
                    className="press cursor-pointer rounded-xl border border-line bg-white/80 px-3 py-2 text-left text-[0.75rem] font-bold text-ink-soft transition hover:text-ink dark:bg-white/4"
                  >
                    Some Open — Only 1 App Fails
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAfterRestartOutcome("still_down");
                      setRestartedBeforePartial(false);
                      setModemOutcome("");
                      setSwitchPower("");
                    }}
                    className={cn(
                      "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
                      afterRestartOutcome === "still_down"
                        ? "border-rose-500/55 bg-rose-500/12 text-ink ring-1 ring-rose-500/25"
                        : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4"
                    )}
                  >
                    Still Down — Nothing Opens
                  </button>
                </OutcomeGroup>
              </StepCard>

              {afterRestartOutcome === "still_down" && (
                <>
                  <ModemQuestion
                    id="raise-anchor-modem-check"
                    number={4}
                    kind="network"
                    value={modemOutcome}
                    onChange={(next) => {
                      setModemOutcome((cur) => (cur === next ? "" : next));
                      setLanLightsOutcome("");
                      setTenMinWaitOutcome("");
                      setSwitchPower("");
                    }}
                  />
                </>
              )}

              {afterRestartOutcome === "still_down" && modemDone && (
                <div className="space-y-4">
                  <StepCard
                    id="raise-anchor-lan-lights"
                    number={5}
                    title="Check the Two Small Round Lights on the LAN Port of That PC"
                    note="Look at the LAN port behind the CPU of that PC and match with the picture below. (Most DSP PCs have only 1 LAN port; only if your PC is one of the very few with 2 LAN cards, switch the cable to the other port and recheck.)"
                  >
                    <LanPortVisual
                      isAdmin={isAdmin}
                      outcome={lanLightsOutcome}
                      onOutcome={chooseLanLights}
                    />

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => chooseLanLights("off")}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition",
                          lanLightsOutcome === "off"
                            ? "border-rose-500/55 bg-rose-500/12 text-ink ring-1 ring-rose-500/25"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4"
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
                        onClick={() => chooseLanLights("blinking_ok")}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition",
                          lanLightsOutcome === "blinking_ok"
                            ? "border-emerald-500/55 bg-emerald-500/12 text-ink ring-1 ring-emerald-500/25"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4"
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
                  </StepCard>

                    {lanLightsOutcome === "off" && (
                      <SwitchPowerQuestion
                        id="raise-anchor-switch-power"
                        number={6}
                        whose="this PC's area"
                        value={switchPower}
                        onChange={(next) => setSwitchPower((cur) => (cur === next ? "" : next))}
                      />
                    )}

                    {lanLightsOutcome === "off" && switchPower === "cut" && (
                      <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-[0.75rem] text-ink">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" />
                          <div className="space-y-1.5">
                            <p className="font-bold">With load shedding where the network switch is, the network cannot work.</p>
                            <p className="text-ink-soft">{switchPowerCutAdvice("this PC's area", mrsPax)} You can continue below.</p>
                            <MrsPaxChips pax={mrsPax} />
                          </div>
                        </div>
                      </div>
                    )}

                    {lanLightsOutcome === "off" && (switchPower === "on" || switchPower === "unknown") && (
                      <div className="space-y-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-[0.75rem] text-ink">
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
              )}

              {afterRestartOutcome === "still_down" &&
                modemDone &&
                lanLightsOutcome === "blinking_ok" && (
                  <StepCard
                    id="raise-anchor-10min-wait"
                    number={6}
                    title="Physical Link Healthy — Wait 10 Minutes & Restart Again"
                    note={<>
                      One fixed light + one blinking light confirms your LAN port is
                      receiving signal cleanly. In most such cases,{" "}
                      <code>10.141.x.x</code> connectivity restores within{" "}
                      <strong>10 minutes</strong> after one more PC restart.
                    </>}
                  >

                    <div className="flex items-center gap-2 rounded-xl border border-sky-500/25 bg-white/75 px-3 py-2 text-[0.75rem] text-ink dark:border-sky-400/20 dark:bg-white/4">
                      <PhoneCall className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
                      <span>
                        If connectivity does not return after waiting 10 minutes
                        &amp; restarting, you can call the{" "}
                        <strong>C&amp;IT Console (PAX: 42046)</strong> or raise
                        this ticket below for the Network Team.
                      </span>
                    </div>

                    <ResumeHint />

                    <OutcomeGroup value={tenMinWaitOutcome} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setTenMinWaitOutcome("resolved")}
                        className={cn(
                          "press cursor-pointer rounded-xl border px-3 py-2.5 text-left text-[0.75rem] font-bold transition",
                          tenMinWaitOutcome === "resolved"
                            ? "border-emerald-500/55 bg-emerald-500/15 text-ink"
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4"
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
                            : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4"
                        )}
                      >
                        Still down after 10 min — Forward to Network Team
                      </button>
                    </OutcomeGroup>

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
                  </StepCard>
                )}
            </div>
          )}

          {isResolvedByUser && (
            <ResolvedExitCard
              title="Great! Your connectivity is back up"
              onExit={onResetForm}
              onUndo={() => {
                setPartialOutcome("");
                setSapPatchOutcome("");
                setSapRestartOutcome("");
                setAfterRestartOutcome("");
                setModemOutcome("");
                setTenMinWaitOutcome("");
                setPagesOutcome("");
              }}
            >
              Thank you for your co-operation. Since your issue was resolved during troubleshooting, you do not need to submit an incident.
            </ResolvedExitCard>
          )}
          </>
          )}
        </div>
      )}

      {mode === "guided" &&
        !isResolvedByUser &&
        pcStart !== "broken" &&
        !(
          (pagesShown && pagesReady(pagesAnswer, pagesOutcome)) ||
          (outageScope === "partial" &&
            partialOutcome === "proceed" &&
            partialSubChecksReady) ||
          (outageScope === "total" &&
            afterRestartOutcome === "still_down" &&
            modemDone &&
            ((lanLightsOutcome === "off" && switchPower !== "") ||
              (lanLightsOutcome === "blinking_ok" &&
                tenMinWaitOutcome === "still_down")))
        ) && (
          <div className="flex items-center gap-2 rounded-xl border border-sky-500/20 bg-white/60 px-3 py-2 text-[0.75rem] text-ink-soft dark:border-sky-400/15 dark:bg-white/3">
            <ShieldAlert className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
            <span>
              Complete the quick check above to unlock Step 2
              {bound ? (forCaller ? " (it is done with the caller on the phone)." : ".") : <> — or choose{" "}
              <strong>Request Visit Directly</strong> above if you cannot run
              checks now.</>}
            </span>
          </div>
        )}

      <WindowsProxyGuideModal
        open={proxyModalOpen}
        onOpenChange={(open) => {
          setProxyModalOpen(open);
          if (!open) guides.mark("proxy");
        }}
      />
      <ChromeHistoryGuideModal
        open={historyGuideOpen}
        onOpenChange={(open) => {
          setHistoryGuideOpen(open);
          if (!open) guides.mark("history");
        }}
      />
    </div>
  );
}
