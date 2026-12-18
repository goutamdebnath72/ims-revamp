"use client";

// components/raise/sapgui/SapGuiInstallTroubleshooter.tsx
//
// THE CHECK OF THE "SAP GUI INSTALLATION" INCIDENT TYPE on the Raise page: it walks the person through the way C&IT installs SAP GUI, so most people finish the installation themselves and no incident is needed. The rules are lib/sap-gui.ts (read its header):
//   1 Windows version (the shared question)  2 old SAP programs  3 the SAP folder in Program Files (x86)  4 restart  5 version (7.30 / 7.50 / 7.70)  6 WinRAR (7.50, 7.70) and Java (7.70)  7 temp folder + download  8 the installation guide (PDF, in a pop-up with a zoom) + the check (SAP Logon, 4 options, ECC Production); SAPUILandscape.exe (7.50 / 7.70) or saplogon.exe (7.30) only if the 4 options are missing; error 88: network check, then (7.50 / 7.70) the security settings, then SAPLIFELINE.exe  9 "did the SAP login page appear?"
// Same contract as the other self-checks: it tells the form when it is complete and what to add to the description (onStateChange), hands over its answers to be saved with the draft (onDraftChange) and takes them back (initialDraft + draftVersion).
// "Leave the form" is the form's own reset (onResetForm): it also deletes the saved draft.

import { noWayOut } from "@/lib/phone-call";
import * as React from "react";
import { BookOpenText, CircleCheck, ListChecks, CircleX, Download, FileDown, FolderX, HardDriveDownload, ListX, MonitorCog, MousePointerClick, Power, ShieldAlert, ShieldCheck, SkipForward, Undo2 } from "lucide-react";
import { Alert, Badge, Button, KeyCap } from "@/components/ui";
import { ChoiceCard as Choice } from "@/components/raise/connectivity/PowerQuestions";
import { DownloadButton } from "@/components/raise/DownloadButton";
import { SapFolderGuideModal } from "@/components/raise/guide/SapFolderGuideModal";
import { AppInstalledGuideModal } from "@/components/raise/guide/AppInstalledGuideModal";
import { SapLogonCheckGuideModal } from "@/components/raise/guide/SapLogonCheckGuideModal";
import { SapLogonSettingsGuideModal } from "@/components/raise/guide/SapLogonSettingsGuideModal";
import { WindowsProxyGuideModal } from "@/components/raise/connectivity/WindowsProxyGuideModal";
import { SapProgramList } from "@/components/raise/guide/SapProgramList";
import { SapProgramsGuideModal } from "@/components/raise/guide/SapProgramsGuideModal";
import { OutcomeGroup, ResolvedExitCard } from "@/components/raise/outcome";
import { WindowsVersionQuestion } from "@/components/raise/shared/WindowsVersionQuestion";
import type { ConnectivityTriageState, SapGuiDraftSnapshot } from "@/components/raise/types";
import { GuidePdfModal } from "./GuidePdfModal";
import {
  INITIAL_SAP_GUI_ANSWERS,
  SAP_GUI_VERSIONS,
  SAP_HELPER_FILES,
  SAP_FOLDER_PARENT,
  SAP_LOGON_INI_FOLDER, SAP_LOGON_EXE_SILENT, SAP_LOGON_EXE_64BIT, SAP_LANDSCAPE_SILENT, SAP_ERROR88_NETWORK, SAP_ERROR88_NETWORK_BAD,
  SAP_LOGON_OPTIONS,
  SAP_LOGON_SHORTCUT,
  SAP_LOGON_TAB,
  chosenVersion,
  sapMayHaveEarlier750or770,
  sapPrereqDownloadHref,
  SAP_PREREQ_APPS,
  sapPrereqFilesOf,
  type SapPrereq,
  type SapPrereqAppId,
  sapGuiDownloadHref,
  sapGuiGuideHref,
  sapGuiStage,
  sapGuiTriage,
  sapHelperDownloadHref,
  versionsFor,
  type SapGuiAnswers,
  type SapGuiStage,
  type SapGuiVersion,
  type SapHelperId,
} from "@/lib/sap-gui";
import type { WindowsVersion } from "@/lib/windows-version";
import { cn } from "dsp-shared/cn";

export interface SapGuiInstallTroubleshooterProps {
  onResetForm: () => void;
  onStateChange: (state: ConnectivityTriageState) => void;
  initialDraft?: SapGuiDraftSnapshot | null;
  draftVersion?: number;
  onDraftChange?: (snapshot: SapGuiDraftSnapshot, lastAnchor: string) => void;
  /** The person raising is an admin or sup-admin: I do not offer "Skip & Raise Directly" (lib/phone-call.ts). */
  isAdmin?: boolean;
}

/** The order of the stages, to know which cards are on the screen. */
const ORDER: SapGuiStage[] = ["os", "programs", "folder", "restart", "version", "winrar", "jre", "download", "install", "done"];
const BADGES = [
  "from-cyan-500 to-teal-600",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-600",
  "from-emerald-500 to-green-600",
  "from-violet-500 to-purple-600",
  "from-sky-500 to-blue-600",
  "from-fuchsia-500 to-pink-600",
  "from-teal-500 to-cyan-600",
] as const;

/** One numbered card of the check. */
function StepBox({ n, id, title, children }: { n: number; id: string; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="space-y-3 rounded-2xl border border-sky-500/20 bg-white/70 p-3.5 dark:border-sky-400/15 dark:bg-white/[0.03]">
      <div className="flex items-start gap-2.5">
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br text-[0.8125rem] font-extrabold text-white shadow-sm ring-2 ring-white/60 dark:ring-white/15", BADGES[(n - 1) % BADGES.length])}>{n}</span>
        <h3 className="pt-0.5 text-[0.875rem] font-bold leading-snug text-ink">{title}</h3>
      </div>
      <div className="space-y-3 pl-0 sm:pl-[2.375rem]">{children}</div>
    </section>
  );
}

const NOTE = "text-[0.75rem] leading-relaxed text-ink-soft";
const KEY = "rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[0.75rem] font-bold text-sky-800 dark:text-sky-200";

/** A small file that is NOT a must: shown with the problem it solves, so a person downloads it only if that problem is really there. */
function OptionalHelper({ when, id, children, extra }: { when: string; id: SapHelperId; children: React.ReactNode; extra?: React.ReactNode }) {
  const file = SAP_HELPER_FILES.find((h) => h.id === id)!;
  return (
    <div className="space-y-2 rounded-xl border border-sky-500/30 bg-white/70 p-3 dark:border-sky-400/25 dark:bg-white/[0.03]">
      <p className="text-[0.8125rem] font-bold text-ink">{when}</p>
      <p className={NOTE}>{children}</p>
      {extra}
      <DownloadButton href={sapHelperDownloadHref(id)} label={`Download ${file.fileName}`} fallbackFilename={file.fileName} className="block" />
    </div>
  );
}

/** "Is this program already on the PC?" for a program the installation needs (WinRAR, Java): look in the list of programs (appwiz.cpl); if it is not there, download it here and install it. One piece for both, so both read and behave the same. WinRAR has two installers (64-bit and 32-bit), so the person is told how to know which one the PC needs. */
function PrereqCheck({ app, value, onChange, children }: { app: SapPrereqAppId; value: SapPrereq; onChange: (v: Exclude<SapPrereq, "">) => void; children?: React.ReactNode }) {
  const a = SAP_PREREQ_APPS.find((x) => x.id === app)!;
  const files = sapPrereqFilesOf(app);
  const [guide, setGuide] = React.useState(false);
  return (
    <>
      <p className={NOTE}>
        {children} Open the list of installed programs (<span className={KEY}>Windows + R</span>, type <span className={KEY}>appwiz.cpl</span>, OK) and look <strong>carefully</strong> for <strong>{a.appName}</strong> (for example <span className={KEY}>{a.listedAs}</span>; the number on your PC may be different).
      </p>
      <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setGuide(true)}>
        <ListChecks className="size-3.5" aria-hidden /> Show Me How
      </Button>
      <div className="space-y-2 rounded-xl border border-sky-500/30 bg-white/70 p-3 dark:border-sky-400/25 dark:bg-white/[0.03]">
        <p className="text-[0.8125rem] font-bold text-ink">If {a.appName} is NOT in the list</p>
        <p className={NOTE}>
          {files.length > 1 ? (
            <>
              Download it here and install it. There are two files: choose the one for your Windows. To know which one, press <span className={KEY}>Windows + Pause/Break</span> (or open <strong>Settings &gt; System &gt; About</strong>) and read <strong>System type</strong>: <strong>64-bit</strong> or <strong>32-bit</strong>. Most PCs are 64-bit.
            </>
          ) : (
            <>Download it here and install it. Then go on.</>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {files.map((f) => (
            <DownloadButton key={f.id} href={sapPrereqDownloadHref(f.id)} label={`Download ${f.label}`} fallbackFilename={f.fileName} />
          ))}
        </div>
      </div>
      <OutcomeGroup value={value} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Choice chosen={value === "present"} onClick={() => onChange("present")} icon={<CircleCheck className="size-4" />} title={`${a.appName} is already in the list`} note="I saw it, so I do not need to install it." />
        <Choice chosen={value === "installed"} onClick={() => onChange("installed")} icon={<Download className="size-4" />} title={`I have installed ${a.appName} now`} note="It was not in the list, so I installed it." />
      </OutcomeGroup>
      <AppInstalledGuideModal open={guide} onOpenChange={setGuide} app={app} />
    </>
  );
}

export function SapGuiInstallTroubleshooter({ onResetForm, onStateChange, initialDraft, draftVersion = 0, onDraftChange, isAdmin = false }: SapGuiInstallTroubleshooterProps) {
  const [a, setA] = React.useState<SapGuiAnswers>(INITIAL_SAP_GUI_ANSWERS);
  const bound = noWayOut(isAdmin);
  React.useEffect(() => {
    if (bound && a.skipped) setA((cur) => ({ ...cur, skipped: false }));
  }, [bound, a.skipped]);
  const [programsGuide, setProgramsGuide] = React.useState(false);
  const [folderGuide, setFolderGuide] = React.useState(false);
  const [pdfOpen, setPdfOpen] = React.useState(false);
  const [logonGuide, setLogonGuide] = React.useState(false);
  const [settingsGuide, setSettingsGuide] = React.useState(false);
  const [proxyGuide, setProxyGuide] = React.useState(false);

  const triage = React.useMemo(() => sapGuiTriage(a), [a]);
  const stage = sapGuiStage(a);
  const reached = (s: SapGuiStage) => ORDER.indexOf(stage) >= ORDER.indexOf(s);
  const version = chosenVersion(a);
  const info = version ? SAP_GUI_VERSIONS[version] : null;

  /** Changing an answer clears the ones after it: an old answer must never decide a new question. */
  const clearAfter: Record<keyof Omit<SapGuiAnswers, "skipped">, Partial<SapGuiAnswers>> = {
    os: { programs: "", folder: "", restarted: false, version: "", winrar: "", jre: "", downloaded: false, outcome: "" },
    programs: { folder: "", restarted: false, version: "", winrar: "", jre: "", downloaded: false, outcome: "" },
    folder: { restarted: false, version: "", winrar: "", jre: "", downloaded: false, outcome: "" },
    restarted: { version: "", winrar: "", jre: "", downloaded: false, outcome: "" },
    version: { winrar: "", jre: "", downloaded: false, outcome: "" },
    winrar: { jre: "", downloaded: false, outcome: "" },
    jre: { downloaded: false, outcome: "" },
    downloaded: { outcome: "" },
    outcome: {},
  };
  const set = <K extends keyof typeof clearAfter>(key: K, value: SapGuiAnswers[K]) =>
    setA((cur) => {
      const next = cur[key] === value ? ("" as SapGuiAnswers[K]) : value; // pressing the chosen answer again clears it
      const cleared = typeof cur[key] === "boolean" ? (!cur[key] as unknown as SapGuiAnswers[K]) : next;
      return { ...cur, ...clearAfter[key], [key]: cleared };
    });

  // tell the form, only when something meant has changed
  const lastEmittedRef = React.useRef("");
  React.useEffect(() => {
    const state: ConnectivityTriageState = { isReadyToProceed: triage.ready, resolvedByUser: triage.advice, summaryLines: triage.summaryLines };
    const serialized = JSON.stringify(state);
    if (serialized === lastEmittedRef.current) return;
    lastEmittedRef.current = serialized;
    onStateChange(state);
  }, [triage, onStateChange]);

  // take a saved draft back (once for each version the form announces)
  const appliedDraftVersionRef = React.useRef(0);
  const lastSnapshotJsonRef = React.useRef("");
  React.useEffect(() => {
    if (!initialDraft || draftVersion <= 0) return;
    if (appliedDraftVersionRef.current === draftVersion) return;
    appliedDraftVersionRef.current = draftVersion;
    const restored: SapGuiAnswers = { ...INITIAL_SAP_GUI_ANSWERS, ...initialDraft };
    lastSnapshotJsonRef.current = JSON.stringify(restored);
    setA(restored);
  }, [initialDraft, draftVersion]);

  const activeAnchor = `raise-anchor-sapgui-${stage}`;
  React.useEffect(() => {
    if (!onDraftChange) return;
    const serialized = JSON.stringify(a);
    if (serialized === lastSnapshotJsonRef.current) return;
    lastSnapshotJsonRef.current = serialized;
    onDraftChange(a, activeAnchor);
  }, [a, activeAnchor, onDraftChange]);

  const allowed = versionsFor(a.os);
  let n = 1;

  return (
    <div className="space-y-4 rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-500/15 pb-3.5 dark:border-sky-400/15">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <MonitorCog className="size-4.5 shrink-0 text-sky-600 dark:text-sky-300" />
            <p className="text-[0.875rem] font-bold text-ink">SAP GUI Installation Check</p>
            <Badge tone="info">Co-operation Solicited</Badge>
          </div>
          <p className="mt-1 max-w-2xl text-[0.75rem] leading-relaxed text-ink-soft">
            Most people can install SAP GUI themselves. Please follow these steps, the same way C&amp;IT installs it: they take about 15 minutes and most problems end here. There are three versions (7.30, 7.50 and 7.70); Windows 7 has only 7.30, the other Windows can choose.
          </p>
        </div>
        {!a.skipped && !bound && (
          <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setA((cur) => ({ ...cur, skipped: true }))}>
            <SkipForward className="size-3.5" aria-hidden /> Skip &amp; Raise Directly
          </Button>
        )}
      </div>

      {a.skipped ? (
        <div id="raise-anchor-sapgui-skipped" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/40 bg-sky-500/10 p-4 text-[0.8125rem] leading-relaxed text-ink dark:border-sky-400/40">
          <div>
            <p className="font-bold">The check is skipped. Please raise the incident below.</p>
            <p className="text-ink-soft">C&amp;IT will see that you raised it without the check.</p>
          </div>
          <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setA((cur) => ({ ...cur, skipped: false }))}>
            <Undo2 className="size-3.5" aria-hidden /> Do the Check Instead
          </Button>
        </div>
      ) : (
        <>
          {/* 1. Windows version */}
          <StepBox n={n++} id="raise-anchor-sapgui-os" title="Which Windows version does this PC have?">
            <WindowsVersionQuestion value={a.os} onChange={(v: Exclude<WindowsVersion, "">) => set("os", v)} anchorId="raise-anchor-sapgui-os-choice" stepLabel="" question="Choose your Windows version" />
            {a.os === "win7" && <Alert tone="info">Windows 7: you will install <strong>SAP GUI 7.30</strong>. It is the only version for Windows 7.</Alert>}
            {(a.os === "win10_11" || a.os === "win8") && <Alert tone="info">Windows 8, 10 and 11: you can install <strong>SAP GUI 7.50</strong>, <strong>7.70</strong> or <strong>7.30</strong>. You will choose in a moment.</Alert>}
          </StepBox>

          {/* 2. Old SAP programs */}
          {reached("programs") && (
            <StepBox n={n++} id="raise-anchor-sapgui-programs" title="Uninstall the old SAP programs">
              <p className={NOTE}>
                {sapMayHaveEarlier750or770(a.os) ? (
                  <>
                    Open the list of installed programs. It is in A to Z order. An earlier SAP GUI may be 7.30, 7.50 or 7.70, so look for both lists below. If any of those programs is there, uninstall it, <strong>one after another</strong>. Every other program must stay.
                  </>
                ) : (
                  <>
                    Open the list of installed programs. If these programs are there, uninstall them <strong>one after another</strong>. Programs of publisher Microsoft Corporation must stay.
                  </>
                )}
              </p>
              <SapProgramList os={a.os} />
              <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setProgramsGuide(true)}>
                <ListX className="size-3.5" aria-hidden /> Show Me How
              </Button>
              <OutcomeGroup value={a.programs} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Choice chosen={a.programs === "none"} onClick={() => set("programs", "none")} icon={<CircleCheck className="size-4" />} title="None of these is in my list" note="There is nothing to remove." />
                <Choice chosen={a.programs === "removed"} onClick={() => set("programs", "removed")} icon={<ListX className="size-4" />} title="I uninstalled all of them" note="None of them is left in the list." />
              </OutcomeGroup>
            </StepBox>
          )}

          {/* 3. The SAP folder */}
          {reached("folder") && (
            <StepBox n={n++} id="raise-anchor-sapgui-folder" title={`Check the SAP folder in ${SAP_FOLDER_PARENT}`}>
              <p className={NOTE}>
                Open <span className={KEY}>C:\{SAP_FOLDER_PARENT}</span> (every SAP GUI version uses this folder). A folder named <strong>SAP</strong> (in capital letters) may still be there, even after uninstalling. It does not go away by itself, and <strong>it stops the new installation</strong>. If it is there, select it and press <KeyCap size="sm">Shift</KeyCap> + <KeyCap size="sm">Delete</KeyCap> to delete it for good, with everything inside.
              </p>
              <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setFolderGuide(true)}>
                <FolderX className="size-3.5" aria-hidden /> Show Me How
              </Button>
              <OutcomeGroup value={a.folder} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Choice chosen={a.folder === "absent"} onClick={() => set("folder", "absent")} icon={<CircleCheck className="size-4" />} title="There is no SAP folder" note="Nothing to delete." />
                <Choice chosen={a.folder === "deleted"} onClick={() => set("folder", "deleted")} icon={<FolderX className="size-4" />} title="It was there and I deleted it" note="The SAP folder is gone now." />
              </OutcomeGroup>
            </StepBox>
          )}

          {/* 4. Restart */}
          {reached("restart") && (
            <StepBox n={n++} id="raise-anchor-sapgui-restart" title="Restart the PC">
              <p className={NOTE}>The PC must be restarted once after the clean-up. Your answers here are saved: if you sign in again, you will come back to this page.</p>
              <OutcomeGroup value={a.restarted ? "yes" : ""} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Choice chosen={a.restarted} onClick={() => set("restarted", true)} icon={<Power className="size-4" />} title="I have restarted the PC" note="The old installation is completely gone." />
              </OutcomeGroup>
            </StepBox>
          )}

          {/* 5. Version */}
          {reached("version") && (
            <StepBox n={n++} id="raise-anchor-sapgui-version" title={allowed.length === 1 ? "Your SAP GUI version" : "Choose the SAP GUI version"}>
              {allowed.length === 1 ? (
                <Alert tone="success">
                  <strong>SAP GUI 7.30</strong> is the only version for Windows 7. It is chosen for you.
                </Alert>
              ) : (
                <OutcomeGroup value={a.version} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {allowed.map((v: SapGuiVersion) => (
                    <Choice key={v} chosen={a.version === v} onClick={() => set("version", v)} icon={<HardDriveDownload className="size-4" />} title={SAP_GUI_VERSIONS[v].label} note={`${SAP_GUI_VERSIONS[v].note} (${SAP_GUI_VERSIONS[v].sizeLabel})`} />
                  ))}
                </OutcomeGroup>
              )}
            </StepBox>
          )}

          {/* 5b. WinRAR, for 7.50 and 7.70 (.rar files) */}
          {info?.needsWinrar && reached("winrar") && (
            <StepBox n={n++} id="raise-anchor-sapgui-winrar" title={`${info.label} needs WinRAR`}>
              <PrereqCheck app="winrar" value={a.winrar} onChange={(v) => set("winrar", v)}>
                The installer of {info.label} is a .rar file. WinRAR is needed to open it.
              </PrereqCheck>
            </StepBox>
          )}

          {/* 6. Java, for 7.70 only */}
          {info?.needsJre && reached("jre") && (
            <StepBox n={n++} id="raise-anchor-sapgui-jre" title="SAP GUI 7.70 needs Java (JRE)">
              <PrereqCheck app="jre" value={a.jre} onChange={(v) => set("jre", v)}>
                SAP GUI 7.70 does not work without Java.
              </PrereqCheck>
            </StepBox>
          )}

          {/* 7. temp folder + download */}
          {info && reached("download") && (
            <StepBox n={n++} id="raise-anchor-sapgui-download" title={`Download ${info.label}`}>
              <ol className="list-decimal space-y-3 pl-5 text-[0.8125rem] leading-relaxed text-ink marker:font-bold marker:text-sky-600 dark:marker:text-sky-300">
                <li>
                  Create a new folder named <span className={KEY}>temp</span>, best on the <strong>Desktop</strong>. (Right-click on the Desktop, choose <strong>New &gt; Folder</strong>, type <strong>temp</strong>.)
                </li>
                <li className="space-y-1.5">
                  <span>
                    Download <strong>{info.fileName}</strong> ({info.sizeLabel}) and save it <strong>in the temp folder</strong>. The file is big, so it can take some minutes.
                  </span>
                  <DownloadButton href={sapGuiDownloadHref(info.id)} label={`Download ${info.label}`} fallbackFilename={info.fileName} className="block" />
                  {info.fileName.endsWith(".rar") && <span className={cn(NOTE, "block")}>A .rar file is unzipped after the download, with WinRAR. The guide shows how.</span>}
                </li>
              </ol>
              <OutcomeGroup value={a.downloaded ? "yes" : ""} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Choice chosen={a.downloaded} onClick={() => set("downloaded", true)} icon={<HardDriveDownload className="size-4" />} title="The file is in my temp folder" note="I am ready to install." />
              </OutcomeGroup>
            </StepBox>
          )}

          {/* 8. The guide, the helper files, and the question */}
          {info && reached("install") && (
            <StepBox n={n++} id="raise-anchor-sapgui-install" title={`Install ${info.label} with the guide`}>
              <div className="flex flex-col items-start gap-2 rounded-xl border border-violet-500/30 bg-violet-500/[0.07] p-3.5 dark:border-violet-400/30">
                <p className="text-[0.8125rem] leading-relaxed text-ink">
                  Follow the installation guide <strong>step by step</strong>. It has pictures, and you can zoom in on any page.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" size="lg" variant="primary" className="gap-2" onClick={() => setPdfOpen(true)}>
                    <BookOpenText className="size-4.5" aria-hidden /> Open the Installation Guide
                  </Button>
                  <a href={`${sapGuiGuideHref(info.id)}?download=1`} className="press inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white/80 px-3.5 text-[0.8125rem] font-bold text-ink transition hover:bg-primary-500/10 dark:bg-white/[0.04]">
                    <FileDown className="size-4" aria-hidden /> Download Guide (PDF)
                  </a>
                </div>
              </div>

              <div id="raise-anchor-sapgui-outcome">
                <p className="text-[0.8125rem] font-bold text-ink">
                  Did the SAP login page appear? <span className="text-red-500">*</span>
                </p>
                <p className={cn(NOTE, "mt-0.5")}>
                  When the installation is complete, a shortcut named <strong>{SAP_LOGON_SHORTCUT}</strong> is on the Desktop. Double-click it. A small window opens: under the tab <strong>{SAP_LOGON_TAB}</strong> it shows <strong>4 options</strong> ({SAP_LOGON_OPTIONS.join(", ")}). Double-click <strong>ECC Production</strong>: the SAP login page opens. You do not have to log in here.
                </p>
                <Button type="button" size="sm" variant="outline" className="mt-2 gap-1.5" onClick={() => setLogonGuide(true)}>
                  <MousePointerClick className="size-3.5" aria-hidden /> Show Me How
                </Button>
                <div className="mt-2 grid gap-2.5">
                  {info.optionsFix === "logonini" ? (
                    <OptionalHelper when="Only if the 4 options are missing" id="logonini">
                      If the small window shows <strong>no options</strong> or an <strong>empty list</strong>, download <strong>saplogon.exe</strong> and double-click it. It puts the file <strong>saplogon.ini</strong> in the folder <span className={KEY}>{SAP_LOGON_INI_FOLDER}</span> on drive C: (this is only for SAP GUI 7.30). {SAP_LOGON_EXE_SILENT} Then open {SAP_LOGON_SHORTCUT} again: the 4 options appear.
                      <span className="mt-1.5 block"><strong>Important:</strong> {SAP_LOGON_EXE_64BIT} To know your Windows, press <span className={KEY}>Windows + Pause/Break</span> and read <strong>System type</strong>. If it says <strong>32-bit</strong>, do not use this file: raise an incident in IMS (type SAP GUI INSTALLATION) or ring the C&amp;IT console on PAX 42046.</span>
                    </OptionalHelper>
                  ) : (
                    <OptionalHelper when="Only if the 4 options are missing" id="landscape">
                      If the small window shows <strong>no options</strong> or an <strong>empty list</strong>, download <strong>SAPUILandscape.exe</strong>, right-click it and choose <strong>Run as administrator</strong>. It puts the DSP systems (such as ECC Production) into {SAP_LOGON_SHORTCUT}. {SAP_LANDSCAPE_SILENT}
                    </OptionalHelper>
                  )}
                  <OptionalHelper
                    when="Only if you see “Logon balancing error 88”"
                    id="lifeline"
                    extra={
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setProxyGuide(true)}>
                          <MousePointerClick className="size-3.5" aria-hidden /> Show Me How: proxy
                        </Button>
                        {info.needsSecuritySettings && (
                          <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => setSettingsGuide(true)}>
                            <ShieldCheck className="size-3.5" aria-hidden /> Show Me How: security settings
                          </Button>
                        )}
                      </div>
                    }
                  >
                    If double-clicking <strong>ECC Production</strong> shows <strong>Logon balancing error 88</strong>, the PC cannot find the way to the SAP server. {SAP_ERROR88_NETWORK} {SAP_ERROR88_NETWORK_BAD}{" "}
                    {info.needsSecuritySettings ? (
                      <>If all of them open well, first do the <strong>security settings</strong> of {SAP_LOGON_SHORTCUT} (Show Me How, below). Then download <strong>SAPLIFELINE.exe</strong>, right-click it and choose <strong>Run as administrator</strong>. It fills the hosts file of the PC. Then try ECC Production again.</>
                    ) : (
                      <>If all of them open well, download <strong>SAPLIFELINE.exe</strong>, right-click it and choose <strong>Run as administrator</strong>. It fills the hosts file of the PC. Then try ECC Production again.</>
                    )}
                  </OptionalHelper>
                </div>
                <OutcomeGroup value={a.outcome} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Choice chosen={a.outcome === "login_page"} onClick={() => set("outcome", "login_page")} icon={<CircleCheck className="size-4" />} title="Yes, the login page appeared" note="The installation is complete." />
                  <Choice chosen={a.outcome === "help"} onClick={() => set("outcome", "help")} icon={<CircleX className="size-4" />} title="No, it did not appear" note="I followed the guide but there is no login page." />
                </OutcomeGroup>
              </div>
            </StepBox>
          )}

          {a.outcome === "login_page" && info && (
            <div id="raise-anchor-sapgui-done">
              <ResolvedExitCard title="You do not need to raise an incident" onExit={onResetForm} onUndo={() => set("outcome", "")} undoLabel="Wait — the login page did not appear">
                The SAP login page appeared, so {info.label} is installed. Thank you for doing the steps yourself. If you cannot log in (forgotten or wrong user id or password), that is a different incident: raise it as SAP PASSWORD / AUTHENTICATION.
              </ResolvedExitCard>
            </div>
          )}

          {a.outcome === "help" && (
            <div id="raise-anchor-sapgui-done" className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-4 text-[0.8125rem] leading-relaxed text-ink dark:border-sky-400/40">
              <p className="font-bold">Please raise the incident for your problem.</p>
              <p className="text-ink-soft">Everything you did above is written into the incident for the administrator. Continue below to raise it.</p>
            </div>
          )}

          {stage !== "done" && (
            <div className="flex items-center gap-2 rounded-xl border border-sky-500/20 bg-white/60 px-3 py-2 text-[0.75rem] text-ink-soft dark:border-sky-400/15 dark:bg-white/[0.03]">
              <ShieldAlert className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
              <span>Do the steps above, one after the other, to unlock Step 2.</span>
            </div>
          )}
        </>
      )}

      <SapProgramsGuideModal open={programsGuide} onOpenChange={setProgramsGuide} os={a.os} />
      <SapFolderGuideModal open={folderGuide} onOpenChange={setFolderGuide} />
      {info && <SapLogonCheckGuideModal open={logonGuide} onOpenChange={setLogonGuide} version={info.id} />}
      {info && (info.id === "750" || info.id === "770") && <SapLogonSettingsGuideModal open={settingsGuide} onOpenChange={setSettingsGuide} version={info.id} />}
      <WindowsProxyGuideModal open={proxyGuide} onOpenChange={setProxyGuide} />
      {info && <GuidePdfModal open={pdfOpen} onOpenChange={setPdfOpen} src={sapGuiGuideHref(info.id)} downloadHref={`${sapGuiGuideHref(info.id)}?download=1`} title={`${info.label} installation guide`} />}
    </div>
  );
}
