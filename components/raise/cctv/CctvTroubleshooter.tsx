"use client";

// components/raise/cctv/CctvTroubleshooter.tsx
//
// THE SELF-CHECK OF THE "CCTV" INCIDENT TYPE on the Raise page. The rules are lib/cctv-triage.ts (read its header: all or some cameras, views seen on a PC over the network or on a TV / monitor plugged into the DVR, the PC's four checks, what the viewer shows); this file only asks the questions and shows the result.
// Same contract as the other self-checks: it tells the form when it is complete and what to add to the description (onStateChange), and it hands over its answers to be saved with the draft (onDraftChange) and takes them back (initialDraft + draftVersion).
// The four PC rows are the shared ServiceChecks, the same as in the Network self-check.

import * as React from "react";
import { ArrowRight, Cable, Cctv, CircleHelp, Info, Monitor, ShieldAlert, Tv, Router, Unplug, Video, VideoOff, Zap, ZapOff } from "lucide-react";
import { Badge } from "@/components/ui";
import { CctvSetupDiagram } from "@/components/cctv/CctvSetupDiagram";
import { ChoiceCard as Choice, MrsPaxChips, ModemQuestion, SwitchPowerQuestion } from "@/components/raise/connectivity/PowerQuestions";
import { useEtlPax, useMrsPax } from "@/components/raise/connectivity/useMrsPax";
import { OutcomeGroup } from "@/components/raise/outcome";
import { StepCard } from "@/components/raise/shared/StepCard";
import { PcStartQuestion } from "@/components/raise/connectivity/PcStartQuestion";
import { ServiceChecks } from "@/components/raise/connectivity/ServiceChecks";
import { WindowsProxyGuideModal } from "@/components/raise/guide/lazyGuides";
import type { CctvDraftSnapshot, ConnectivityTriageState } from "@/components/raise/types";
import { cctvTriage, INITIAL_CCTV_ANSWERS, type CctvLink, type CctvModem, type CctvPower, type CctvScope, type CctvVerdict, type CctvViewer } from "@/lib/cctv-triage";
import type { PcStartAnswer } from "@/lib/pc-start";
import { INITIAL_SERVICE_STATUS, SERVICES, tallyServices, type ServiceId, type ServiceStatus } from "@/lib/connectivity-services";
import { cn } from "dsp-shared/cn";
import { useWayOut, WayOutPanel, WayOutSwitch } from "@/components/raise/shared/SelfCheckWayOut";

export interface CctvTroubleshooterProps {
  onStateChange: (state: ConnectivityTriageState) => void;
  initialDraft?: CctvDraftSnapshot | null;
  draftVersion?: number;
  onDraftChange?: (snapshot: CctvDraftSnapshot, lastAnchor: string) => void;
  /** The person raising is an admin or sup-admin: I do not offer "Request Visit Directly" (lib/phone-call.ts). */
  isAdmin?: boolean;
}

/** The verdict card's colours, by verdict: network = the app's blue, Telecom = violet, a screen that does not use the network = amber. */
const VERDICT_STYLE: Record<Exclude<CctvVerdict, "">, string> = {
  network: "border-sky-500/40 bg-sky-500/10 dark:border-sky-400/40",
  camera_or_cable: "border-violet-500/40 bg-violet-500/10 dark:border-violet-400/40",
  not_network: "border-violet-500/40 bg-violet-500/10 dark:border-violet-400/40",
  power_cut: "border-amber-500/45 bg-amber-500/10 dark:border-amber-400/45",
  switch_power_cut: "border-amber-500/45 bg-amber-500/10 dark:border-amber-400/45",
  direct_screen: "border-amber-500/45 bg-amber-500/10 dark:border-amber-400/45",
  pc_not_starting: "border-amber-500/45 bg-amber-500/10 dark:border-amber-400/45",
  dvr_unreachable: "border-sky-500/40 bg-sky-500/10 dark:border-sky-400/40",
};

export function CctvTroubleshooter({ onStateChange, initialDraft, draftVersion = 0, onDraftChange, isAdmin = false }: CctvTroubleshooterProps) {
  // the way out of the check ("Request Visit Directly"), one module for the Network, Biometric and CCTV checks (components/raise/shared/SelfCheckWayOut.tsx); an admin or sup-admin has none
  const wayOut = useWayOut("cctv", isAdmin);
  const { restore: restoreWayOut } = wayOut;
  const [scope, setScope] = React.useState<CctvScope>(INITIAL_CCTV_ANSWERS.scope);
  const [link, setLink] = React.useState<CctvLink>(INITIAL_CCTV_ANSWERS.link);
  const [pcStart, setPcStart] = React.useState<PcStartAnswer>(INITIAL_CCTV_ANSWERS.pcStart);
  const [services, setServices] = React.useState(INITIAL_SERVICE_STATUS);
  const [viewer, setViewer] = React.useState<CctvViewer>(INITIAL_CCTV_ANSWERS.viewer);
  const [power, setPower] = React.useState<CctvPower>(INITIAL_CCTV_ANSWERS.power);
  const [modem, setModem] = React.useState<CctvModem>(INITIAL_CCTV_ANSWERS.modem);
  const [switchPower, setSwitchPower] = React.useState<CctvPower>(INITIAL_CCTV_ANSWERS.switchPower);
  // the MRS department's PAX numbers are fetched only when the person says there is load shedding (at the DVR's place or at the network switch)
  const mrsPax = useMrsPax(power === "cut" || switchPower === "cut");
  // ETL's PAX numbers, read only when the PC does not start
  const etlPax = useEtlPax(pcStart === "broken");
  const [proxyModalOpen, setProxyModalOpen] = React.useState(false);

  const triage = React.useMemo(() => cctvTriage({ scope, link, pcStart, services, viewer, power, modem, switchPower }, { mrsPax, etlPax }), [scope, link, pcStart, services, viewer, power, modem, switchPower, mrsPax, etlPax]);

  // pressing the chosen answer again clears it; changing an earlier answer clears the later ones, so an old answer never decides a new question
  const clearFrom = {
    pcStart: () => setPcStart(""),
    services: () => setServices(INITIAL_SERVICE_STATUS),
    modem: () => setModem(""),
    viewer: () => setViewer(""),
    switchPower: () => setSwitchPower(""),
  };
  /** Everything asked after the PC's four checks (the modem, the viewer, the switch's power). */
  const clearAfterServices = () => { clearFrom.modem(); clearFrom.viewer(); clearFrom.switchPower(); };
  const chooseScope = (next: CctvScope) => {
    setScope((cur) => (cur === next ? "" : next));
    setPower("");
    setLink("");
    clearFrom.pcStart();
    clearFrom.services();
    clearAfterServices();
  };
  const choosePower = (next: CctvPower) => {
    setPower((cur) => (cur === next ? "" : next));
    setLink("");
    clearFrom.pcStart();
    clearFrom.services();
    clearAfterServices();
  };
  const chooseLink = (next: CctvLink) => {
    setLink((cur) => (cur === next ? "" : next));
    clearFrom.pcStart();
    clearFrom.services();
    clearAfterServices();
  };
  const choosePcStart = (next: PcStartAnswer) => {
    setPcStart((cur) => (cur === next ? "" : next));
    clearFrom.services();
    clearAfterServices();
  };
  const chooseModem = (next: CctvModem) => {
    setModem((cur) => (cur === next ? "" : next));
    clearFrom.viewer();
    clearFrom.switchPower();
  };
  const chooseViewer = (next: CctvViewer) => {
    setViewer((cur) => (cur === next ? "" : next));
    clearFrom.switchPower();
  };
  const chooseSwitchPower = (next: CctvPower) => setSwitchPower((cur) => (cur === next ? "" : next));
  // a changed PC answer clears what was asked after it: those questions depend on how the four checks stand
  const setOneService = (id: ServiceId, next: ServiceStatus) => {
    setServices((prev) => ({ ...prev, [id]: prev[id] === next ? "" : next }));
    clearAfterServices();
  };
  const markRemainingNotApplicable = () => {
    clearAfterServices();
    setServices((prev) => {
      const next = { ...prev };
      SERVICES.forEach((s) => {
        if (s.optional && next[s.id] === "") next[s.id] = "not_applicable";
      });
      return next;
    });
  };

  // tell the form, only when something meant has changed
  const lastEmittedRef = React.useRef("");
  React.useEffect(() => {
    const state: ConnectivityTriageState = wayOut.skipping ? { ...wayOut.state, resolvedByUser: false } : { isReadyToProceed: triage.ready, resolvedByUser: false, summaryLines: triage.summaryLines };
    const serialized = JSON.stringify(state);
    if (serialized === lastEmittedRef.current) return;
    lastEmittedRef.current = serialized;
    onStateChange(state);
  }, [triage, onStateChange, wayOut.skipping, wayOut.state]);

  // take a saved draft back (once for each version the form announces)
  const appliedDraftVersionRef = React.useRef(0);
  const lastSnapshotJsonRef = React.useRef("");
  React.useEffect(() => {
    if (!initialDraft || draftVersion <= 0) return;
    if (appliedDraftVersionRef.current === draftVersion) return;
    appliedDraftVersionRef.current = draftVersion;
    const restored: CctvDraftSnapshot & { link: CctvLink; pcStart: PcStartAnswer } = {
      scope: initialDraft.scope ?? "",
      link: initialDraft.link === "tv" ? "screen" : (initialDraft.link ?? ""),
      services: initialDraft.services ?? INITIAL_SERVICE_STATUS,
      // a draft saved before the question existed has no answer; one whose PC items were already tried is read as "the PC starts"
      pcStart: initialDraft.pcStart ?? (Object.values(initialDraft.services ?? {}).some((v) => v !== "") ? "ok" : ""),
      viewer: initialDraft.viewer ?? "",
      power: initialDraft.power ?? "",
      modem: initialDraft.modem ?? "",
      switchPower: initialDraft.switchPower ?? "",
      mode: initialDraft.mode ?? "guided",
      skipConfirmed: Boolean(initialDraft.skipConfirmed),
      skipNote: initialDraft.skipNote ?? "",
    };
    lastSnapshotJsonRef.current = JSON.stringify(restored);
    setScope(restored.scope);
    setLink(restored.link);
    setPcStart(restored.pcStart);
    setServices(restored.services);
    setViewer(restored.viewer ?? "");
    setPower(restored.power ?? "");
    setModem(restored.modem ?? "");
    setSwitchPower(restored.switchPower ?? "");
    restoreWayOut(restored);
  }, [initialDraft, draftVersion, restoreWayOut]);

  // which of the later questions are asked (the rules are lib/cctv-triage.ts: the same conditions, seen from the screen)
  const pcTally = tallyServices(services);
  const pcBranch = scope === "all" && (power === "on" || power === "unknown") && link === "pc";
  const askServices = pcBranch && pcStart === "ok";
  const pcFailing = askServices && pcTally.failing.length > 0;
  const askModem = pcFailing;
  const pcNetworkFine = askServices && (pcFailing ? modem === "fixed" : pcTally.allAnswered);
  const askViewer = pcNetworkFine;
  const askSwitch = askServices && ((pcFailing && (modem === "none" || modem === "not_fixed")) || (pcNetworkFine && viewer === "no_connect"));

  const activeAnchor =
    wayOut.skipping ? "raise-anchor-cctv-skip"
    : scope === "" ? "raise-anchor-cctv-scope"
    : scope === "all" && power === "" ? "raise-anchor-cctv-power"
    : scope === "all" && power !== "cut" && link === "" ? "raise-anchor-cctv-link"
    : askSwitch ? "raise-anchor-cctv-switch"
    : askViewer ? "raise-anchor-cctv-viewer"
    : askModem ? "raise-anchor-cctv-modem"
    : pcBranch && pcStart === "" ? "raise-anchor-cctv-pc-start"
    : askServices ? "raise-anchor-cctv-services"
    : "raise-anchor-cctv-result";

  // hand the answers to the form to be saved with the draft
  React.useEffect(() => {
    if (!onDraftChange) return;
    const snapshot: CctvDraftSnapshot = { scope, link, pcStart, services, viewer, power, modem, switchPower, mode: wayOut.mode, skipConfirmed: wayOut.skipConfirmed, skipNote: wayOut.skipNote };
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastSnapshotJsonRef.current) return;
    lastSnapshotJsonRef.current = serialized;
    onDraftChange(snapshot, activeAnchor);
  }, [scope, link, pcStart, services, viewer, power, modem, switchPower, wayOut.mode, wayOut.skipConfirmed, wayOut.skipNote, activeAnchor, onDraftChange]);

  return (
    <div className="space-y-4 rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
      <div className="border-b border-sky-500/15 pb-3.5 dark:border-sky-400/15">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Cctv className="size-4.5 shrink-0 text-sky-600 dark:text-sky-300" />
            <p className="text-[0.875rem] font-bold text-ink">CCTV Camera Check</p>
            <Badge tone="info">Co-operation Solicited</Badge>
          </div>
          <WayOutSwitch wayOut={wayOut} />
        </div>
        <p className="mt-1 max-w-2xl text-[0.75rem] leading-relaxed text-ink-soft">
          A camera view can be lost for want of <strong>power</strong> at the DVR, in the <strong>network</strong> that carries it to a PC, or in the <strong>DVR, the cameras or their cables</strong>. A few quick answers tell us which team should come, so the right people reach you first.
        </p>
        <CctvSetupDiagram className="mt-3" />
      </div>

      {wayOut.skipping ? (
        <WayOutPanel wayOut={wayOut} id="raise-anchor-cctv-skip" />
      ) : (
        <>
      <StepCard id="raise-anchor-cctv-scope" number={1} title={<>Which camera views are missing? <span className="text-red-500">*</span></>}>
        <OutcomeGroup value={scope} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Choice chosen={scope === "all"} onClick={() => chooseScope("all")} icon={<VideoOff className="size-4" />} title="All the cameras" note="Every camera of this DVR shows no view." />
          <Choice chosen={scope === "some"} onClick={() => chooseScope("some")} icon={<Video className="size-4" />} title="Only some cameras" note="The other cameras of this DVR show their views properly." />
        </OutcomeGroup>
      </StepCard>

      {scope === "all" && (
        <StepCard
          id="raise-anchor-cctv-power"
          number={2}
          title={<>Is there load shedding (a power cut) at the place where the DVR is? <span className="text-red-500">*</span></>}
          note="The DVR is often far from where you watch, and a power cut there is the commonest reason every view is gone. Please ask the people at that place, or check with their PAX."
        >
          <OutcomeGroup value={power} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Choice chosen={power === "cut"} onClick={() => choosePower("cut")} icon={<ZapOff className="size-4" />} title="Yes, power is off" note="Load shedding / no power at the DVR's place." />
            <Choice chosen={power === "on"} onClick={() => choosePower("on")} icon={<Zap className="size-4" />} title="No, power is on" note="The DVR's place has power." />
            <Choice chosen={power === "unknown"} onClick={() => choosePower("unknown")} icon={<CircleHelp className="size-4" />} title="Could not find out" note="Nobody there could be reached." />
          </OutcomeGroup>
        </StepCard>
      )}

      {scope === "all" && (power === "on" || power === "unknown") && (
        <StepCard id="raise-anchor-cctv-link" number={3} title={<>How are the camera views seen here? <span className="text-red-500">*</span></>}>
          <OutcomeGroup value={link} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Choice chosen={link === "pc"} onClick={() => chooseLink("pc")} icon={<Monitor className="size-4" />} title="On a PC" note="Opened through the viewer software or a browser, over the network." />
            <Choice chosen={link === "screen"} onClick={() => chooseLink("screen")} icon={<Tv className="size-4" />} title="On a TV or monitor" note="Plugged straight into the DVR with an HDMI, VGA or AV cable." />
          </OutcomeGroup>
        </StepCard>
      )}

      {pcBranch && (
        <PcStartQuestion id="raise-anchor-cctv-pc-start" number={4} lead="Go to the PC that shows the cameras (it may be a different PC from the one you are using for this form)." value={pcStart} onChange={choosePcStart} />
      )}

      {askServices && (
        <StepCard
          id="raise-anchor-cctv-services"
          number={5}
          title={<>On that PC, check the items below: <span className="text-red-500">*</span></>}
          note={<>They all come through the same DSP network as the camera views. <code>www.dsp.com</code>, <code>SAP</code> &amp; <code>iLink</code> work inside DSP Intranet even without Internet. <code>sail.in</code> &amp; <code>Google</code> work only when Internet &amp; Windows Proxy are set.</>}
        >
          <ServiceChecks statuses={services} onSet={setOneService} onMarkRemainingNotApplicable={markRemainingNotApplicable} onOpenProxyGuide={() => setProxyModalOpen(true)} />
        </StepCard>
      )}

      {askModem && <ModemQuestion id="raise-anchor-cctv-modem" number={6} value={modem} onChange={chooseModem} kind="services" />}

      {askViewer && (
        <StepCard id="raise-anchor-cctv-viewer" number={pcFailing ? 7 : 6} title={<>What does the camera viewer on that PC show? <span className="text-red-500">*</span></>}>
          <OutcomeGroup value={viewer} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Choice chosen={viewer === "no_connect"} onClick={() => chooseViewer("no_connect")} icon={<Unplug className="size-4" />} title="It cannot connect to the DVR" note="Offline, device not found, or a connection error." />
            <Choice chosen={viewer === "no_picture"} onClick={() => chooseViewer("no_picture")} icon={<VideoOff className="size-4" />} title="It connects, but pictures are black" note="The camera tiles appear, but show no picture." />
          </OutcomeGroup>
        </StepCard>
      )}

      {askSwitch && <SwitchPowerQuestion id="raise-anchor-cctv-switch" number={askViewer && pcFailing ? 8 : 7} whose={pcNetworkFine ? "the DVR's area" : "this PC's area"} value={switchPower} onChange={chooseSwitchPower} />}

      {triage.ready && triage.verdict !== "" ? (
        <div id="raise-anchor-cctv-result" className={cn("rounded-xl border p-4", VERDICT_STYLE[triage.verdict])}>
          <div className="flex items-start gap-2.5">
            <ArrowRight className="mt-0.5 size-4 shrink-0 text-ink" />
            <div className="space-y-1.5 text-[0.8125rem] leading-relaxed text-ink">
              <p className="font-bold">{triage.headline}</p>
              <p className="text-ink-soft">{triage.advice}</p>
              {(triage.verdict === "power_cut" || triage.verdict === "switch_power_cut") && <MrsPaxChips pax={mrsPax} />}
              {triage.verdict === "pc_not_starting" && <MrsPaxChips pax={etlPax} label="PAX No. of ETL -" />}
              <p className="flex flex-wrap items-center gap-2 pt-0.5 text-[0.75rem] font-semibold">
                <Cable className="size-4 shrink-0" />
                Looked at first by: <Badge tone="info">{triage.team}</Badge>
              </p>
              <p className="flex items-start gap-1.5 text-[0.75rem] text-ink-soft">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                This result is written into the incident for the administrator. Continue below to raise it.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-sky-500/20 bg-white/60 px-3 py-2 text-[0.75rem] text-ink-soft dark:border-sky-400/15 dark:bg-white/[0.03]">
          <ShieldAlert className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
          <span>Answer the question(s) above to unlock Step 2.</span>
        </div>
      )}

        </>
      )}

      <WindowsProxyGuideModal open={proxyModalOpen} onOpenChange={setProxyModalOpen} />
    </div>
  );
}
