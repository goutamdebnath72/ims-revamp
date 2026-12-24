// lib/sap-gui.ts
//
// THE LOGIC OF THE "SAP GUI INSTALLATION" INCIDENT TYPE, pure (no screen, no database). The screen is components/raise/sapgui/SapGuiInstallTroubleshooter.tsx.
// The owner's way (2026-12-13) of putting SAP GUI on a PC, which this check walks the person through BEFORE an incident is raised:
//   1. Which Windows? Windows 7 -> SAP GUI 7.30 (no choice). Windows 8 / 8.1 / 10 / 11 -> 7.50, 7.70 or 7.30 (the owner, 2026-12-13: 7.30 can be installed there too; 7.70 needs Java, JRE).
//   2. Is any SAP left from before? In the list of installed programs: on WINDOWS 7 the 4 programs of SAP_PROGRAMS_WIN7 (the exact names, from the owner's own 7.30 guide); on WINDOWS 10 / 11 an earlier SAP GUI 7.50 / 7.70 leaves only ONE program (very rarely two, placed together) whose name starts with SAP, and only those are uninstalled. One after another.
//   3. The folder SAP (capital letters) in C:\Program Files (x86) (SAP_FOLDER_PARENT; every SAP GUI version puts it THERE, not in C:\Program Files) is not removed by uninstalling, and when it stays it BLOCKS the new installation: it is deleted by hand.
//   4. The PC is restarted.
//   5. The version is chosen. 7.50 and 7.70 come as a .rar file, so WINRAR must be on the PC (a 64-bit and a 32-bit installer); 7.70 also needs Java (JRE). Each is checked in the same list of programs (appwiz.cpl) and, if it is not there, downloaded from the raise page (SAP_PREREQ_FILES; the owner's files, given 2026-12-13).
//   6. A folder "temp" is made (best on the Desktop) and the file of the version is downloaded into it.
//   7. The installation guide (a PDF, read in IMS with a zoom) is followed. Then the CHECK (the owner, 2026-12-13): the shortcut SAP Logon on the Desktop -> the 4 options under Connections -> ECC Production -> the SAP sign-in page.
//      Options missing: 7.50 / 7.70 run SAPUILandscape.exe (no window, invisible), 7.30 runs saplogon.exe (64-bit Windows only). "Logon balancing error 88": check dsp.com, Google and the proxy; if all open, 7.50 / 7.70 first do the Security Settings (Default Action: Allow), then run SAPLIFELINE.exe (7.30: SAPLIFELINE.exe straight away).
//      The check after it: the shortcut SAP_LOGON_SHORTCUT on the Desktop -> the window shows the 4 SAP_LOGON_OPTIONS under the tab SAP_LOGON_TAB -> double-click ECC Production -> the SAP sign-in page.
//   8. "Did the SAP sign-in page appear?" Yes: the installation is complete and nothing is raised (a wrong or forgotten user id / password is another incident type, SAP PASSWORD, so it is never asked here). No: the form opens and the log below goes into the incident.
// The files are in downloads/ on the server (downloads/README.md), the guides are assets/sap-gui-guides/*.pdf (built by scripts/sap-gui-guides).

import { WINDOWS_VERSION_LABEL, type WindowsVersion } from "./windows-version";
import type { NeedTriage } from "./need-check";

/** THE PROGRAMS TO UNINSTALL ON WINDOWS 7, as they are written in the list of installed programs (the marked rows of the owner's own 7.30 guide, 2026-12-13). One place: the pop-up, the step and the log take them from here (the PDF guides repeat them in scripts/sap-gui-guides/guides.mjs, and a test keeps both the same).
 *  Programs whose Publisher is Microsoft Corporation (Microsoft Visual C++ ...) are NOT on the list: they stay. */
export interface SapProgramToRemove {
  name: string;
  /** The Publisher column of the list, which tells these apart from the Microsoft ones of the same name. */
  publisher: string;
  /** A word on the row when it helps. */
  note?: string;
}
export const SAP_PROGRAMS_WIN7: readonly SapProgramToRemove[] = [
  // Written exactly as the owner's own PC (SAP GUI 7.30 installed) shows them, 2026-12-13: VS2005 and VS2008 have NO space before "(x86)", VS2010 has one.
  { name: "Microsoft redistributable runtime DLLs VS2005 SP1(x86)", publisher: "SAP" },
  { name: "Microsoft redistributable runtime DLLs VS2008 SP1(x86)", publisher: "SAP AG" },
  { name: "Microsoft redistributable runtime DLLs VS2010 SP1 (x86)", publisher: "SAP" },
  { name: "SAP GUI for Windows 7.30", publisher: "SAP AG" },
];

/** An earlier SAP GUI 7.50 or 7.70 (the owner, 2026-12-13) leaves only ONE program in the list (very rarely two, placed one after the other) whose NAME STARTS WITH "SAP". Only that program, or those two, are uninstalled; there is no fixed name to list. */
export const SAP_PROGRAMS_STARTS_WITH_SAP_RULE = "A program whose name starts with SAP";
/** What that one program looks like on the owner's PC with SAP GUI 7.50 (Publisher "SAP SE"); 7.70 is written the same way with 7.70. */
export const SAP_PROGRAM_750_EXAMPLE = { name: "SAP GUI for Windows 7.50 (Patch 4)", publisher: "SAP SE" } as const;

/** The SAP folder: every SAP GUI version (7.30, 7.50, 7.70) makes it in Program Files (x86), NOT in Program Files (the owner, 2026-12-13). A 32-bit Windows has only "Program Files". */
export const SAP_FOLDER_PARENT = "Program Files (x86)";
export const SAP_FOLDER_PATH = `C:\\${SAP_FOLDER_PARENT}\\SAP`;

/** THE CHECK AFTER THE INSTALLATION (the owner's pictures, 2026-12-13): the shortcut on the Desktop is named "SAP Logon" (not "SAP Logon Pad"); the window shows its 4 options under the tab "Connections" (the tabs are Favorites, Shortcuts, Connections). One place, so the screen, the pop-up and the PDFs say the same. */
export const SAP_LOGON_SHORTCUT = "SAP Logon";
export const SAP_LOGON_TAB = "Connections";
export const SAP_LOGON_OPTIONS = ["BI Production", "ECC Production", "End User Training", "SCM Production"] as const;

/** Windows 7 can only have had SAP GUI 7.30. Windows 8 / 8.1 / 10 / 11 can have had any of the three, so the person looks for the programs of 7.50 / 7.70 too. */
export const sapMayHaveEarlier750or770 = (os: WindowsVersion): boolean => os !== "" && os !== "win7";

export type SapGuiVersion = "730" | "750" | "770";
export type SapPrograms = "" | "none" | "removed";
export type SapFolder = "" | "absent" | "deleted";
/** A program the installation needs (WinRAR, Java): was it already in the list of programs, or did the person install it now. */
export type SapPrereq = "" | "present" | "installed";
export type SapJre = SapPrereq;
export type SapOutcome = "" | "login_page" | "help";

export interface SapGuiAnswers {
  os: WindowsVersion;
  programs: SapPrograms;
  folder: SapFolder;
  restarted: boolean;
  version: "" | SapGuiVersion;
  winrar: SapPrereq;
  jre: SapJre;
  downloaded: boolean;
  outcome: SapOutcome;
  /** The person skipped the whole check ("Skip & Raise Directly"). */
  skipped: boolean;
}

export const INITIAL_SAP_GUI_ANSWERS: SapGuiAnswers = { os: "", programs: "", folder: "", restarted: false, version: "", winrar: "", jre: "", downloaded: false, outcome: "", skipped: false };

export interface SapGuiVersionInfo {
  id: SapGuiVersion;
  /** "SAP GUI 7.50" */
  label: string;
  short: string;
  /** The file the person downloads (as named on the server). */
  fileName: string;
  /** Start of the file's name in downloads/ (found by prefix, any case: lib/downloadFile.ts). */
  filePrefix: string;
  /** About how big, for the person's patience. */
  sizeLabel: string;
  /** 7.50 and 7.70 are .rar files: WinRAR must be on the PC to open them. */
  needsWinrar: boolean;
  needsJre: boolean;
  /** SAPUILandscape.exe (the DSP systems in SAP Logon Pad) is needed on 7.50 and 7.70 only, not on 7.30 (the owner, 2026-12-13). */
  /** 7.50 and 7.70 only: when "Logon balancing error 88" shows, the Security Settings of SAP Logon (Default Action: Allow) are done BEFORE SAPLIFELINE.exe is run (the owner, 2026-12-13). 7.30 has no such settings. */
  needsSecuritySettings: boolean;
  /** The file that brings the 4 options back if they are missing: 7.30 uses saplogon.exe (it puts saplogon.ini in C:\sap, a folder only 7.30 uses); 7.50 and 7.70 have no saplogon.ini, so theirs is SAPUILandscape.exe again (the owner, 2026-12-13). */
  optionsFix: "logonini" | "landscape";
  note: string;
}

export const SAP_GUI_VERSIONS: Record<SapGuiVersion, SapGuiVersionInfo> = {
  "730": { id: "730", label: "SAP GUI 7.30", short: "7.30", fileName: "SAPinstaller730.exe", filePrefix: "sapinstaller730", sizeLabel: "about 495 MB", needsWinrar: false, needsJre: false, needsSecuritySettings: false, optionsFix: "logonini", note: "The older one. The only choice for Windows 7; it also works on Windows 8, 10 and 11." },
  "750": { id: "750", label: "SAP GUI 7.50", short: "7.50", fileName: "sapgui750.rar", filePrefix: "sapgui750", sizeLabel: "about 459 MB", needsWinrar: true, needsJre: false, needsSecuritySettings: true, optionsFix: "landscape", note: "A .rar file: it is unzipped with WinRAR after the download." },
  "770": { id: "770", label: "SAP GUI 7.70", short: "7.70", fileName: "sapgui770.rar", filePrefix: "sapgui770", sizeLabel: "about 535 MB", needsWinrar: true, needsJre: true, needsSecuritySettings: true, optionsFix: "landscape", note: "A .rar file, unzipped with WinRAR. The newest one. It needs Java (JRE) on the PC." },
};

/**
 * The small helper files (the owner, 2026-12-13).
 *  - SAPUILandscape.exe (7.50 and 7.70): NOT a must, NOT run by default (the owner, 2026-12-13). Only if the 4 options in SAP Logon are missing. No window opens; it does its work invisibly (SAP_LANDSCAPE_SILENT).
 *  - saplogon.exe (7.30 ONLY): NOT a must. Only if the 4 options in the small SAP Logon window are missing or the list is empty. It is a self-extracting file that puts saplogon.ini in the folder SAP_LOGON_INI_FOLDER (C:\sap, directly on drive C:; only SAP GUI 7.30 uses that folder, 7.50 and 7.70 have no saplogon.ini).
 *  - SAPLIFELINE.exe: NOT a must. Run as administrator it fills the hosts file of the PC (the list the PC uses to find a server by its name). Only if the network is fine but double-clicking ECC Production shows "Logon balancing error 88" (the PC cannot find the way to the SAP server).
 */
export const SAP_HELPER_FILES = [
  { id: "landscape", fileName: "SAPUILandscape.exe", filePrefix: "sapuilandscape", what: "7.50 and 7.70 only: puts the DSP SAP systems (such as ECC Production) into SAP Logon. Only if the 4 options are missing." },
  { id: "logonini", fileName: "saplogon.exe", filePrefix: "saplogon", what: "SAP GUI 7.30 only, 64-bit Windows only: puts saplogon.ini in the folder C:\\sap, and the 4 options come back." },
  { id: "lifeline", fileName: "SAPLIFELINE.exe", filePrefix: "saplifeline", what: "Fixes \"Logon balancing error 88\": it adds the SAP server names to the hosts file of the PC." },
] as const;
/** The folder saplogon.exe puts saplogon.ini in (confirmed by the owner's picture, 2026-12-13). ONE place to correct it (the screen and the PDFs, scripts/sap-gui-guides/guides.mjs, say the same). */
export const SAP_LOGON_INI_FOLDER = "C:\\sap";
/** What saplogon.exe looks like when it runs, and where it works (the owner, 2026-12-13): NO window opens, nothing is seen; it only puts saplogon.ini in place. It is built for 64-bit Windows ONLY. Said once here; the screen and the PDFs (scripts/sap-gui-guides/guides.mjs) say the same. */
/** SAPUILandscape.exe also opens no window (the owner, 2026-12-13). Said once here; the PDFs repeat it (a test keeps them equal). */
export const SAP_LANDSCAPE_SILENT = "No window opens. It does its work invisibly. Wait a little, then open SAP Logon again and look at the 4 options.";
/** "Logon balancing error 88" (the owner, 2026-12-13): the PC must first be able to reach the network. Check dsp.com, the Internet (Google) and the proxy; only if all of them open, go on to the fix. */
export const SAP_ERROR88_NETWORK = "First make sure the proxy is set right (if your PC uses one). Then check that the website dsp.com opens, and that the Internet (for example Google) opens. The Internet opens only when the proxy is right and the network is up.";
export const SAP_ERROR88_NETWORK_BAD = "If any of them does not open, the problem is the proxy or the network, not SAP. Raise an incident for it.";
/** The pictures of the Security Settings of SAP Logon (menu > Options > Security > Security Settings > Default Action: Allow), per version. The pop-up and the PDFs show the same ones. */
export const SAP_SECURITY_SETTINGS_PICTURES = {
  "750": ["g750-007-014", "g750-007-015", "g750-008-016", "g750-008-017"],
  "770": ["g770-005-010", "g770-006-011", "g770-006-012", "g770-006-013"],
} as const;
export const SAP_LOGON_EXE_SILENT = "No window opens and nothing is seen on the screen. It runs by itself and puts the file in place in a moment.";
export const SAP_LOGON_EXE_64BIT = "saplogon.exe works only on 64-bit Windows. It will not run on 32-bit Windows.";
export type SapHelperId = (typeof SAP_HELPER_FILES)[number]["id"];

/**
 * THE PROGRAMS THE INSTALLATION NEEDS (the owner, 2026-12-13). The person first looks for each in the list of programs (appwiz.cpl); if it is not there, the file is downloaded from the raise page and installed.
 *  - WinRAR for 7.50 and 7.70 (the installer is a .rar file): a 64-bit installer and a 32-bit one.   - Java (JRE) for 7.70 (the one file is 32-bit and works on both).
 * `listedAs` is how the program is written in the list on the owner's PC (the guide picture marks that row).
 * The files are in downloads/ (README there), found by the start of the name.
 */
export const SAP_PREREQ_APPS = [
  { id: "winrar", appName: "WinRAR", letter: "W", listedAs: "WinRAR 7.23 (64-bit)" },
  { id: "jre", appName: "Java", letter: "J", listedAs: "Java 8 Update 111" },
] as const;
export type SapPrereqAppId = (typeof SAP_PREREQ_APPS)[number]["id"];

export const SAP_PREREQ_FILES = [
  { id: "winrar64", app: "winrar", label: "WinRAR for 64-bit Windows", fileName: "winrar-x64-713.exe", filePrefix: "winrar-x64" },
  { id: "winrar32", app: "winrar", label: "WinRAR for 32-bit Windows", fileName: "wrar401.exe", filePrefix: "wrar" },
  { id: "jre", app: "jre", label: "Java (JRE)", fileName: "jre-8u111-windows-i586.exe", filePrefix: "jre" },
] as const;
export type SapPrereqId = (typeof SAP_PREREQ_FILES)[number]["id"];
export const isSapPrereqId = (v: unknown): v is SapPrereqId => SAP_PREREQ_FILES.some((f) => f.id === v);
export const sapPrereqFilesOf = (app: SapPrereqAppId) => SAP_PREREQ_FILES.filter((f) => f.app === app);
export const sapPrereqDownloadHref = (id: SapPrereqId) => `/api/downloads/sap-gui-prereq?f=${id}`;

export const isSapGuiVersion = (v: unknown): v is SapGuiVersion => v === "730" || v === "750" || v === "770";
export const isSapHelperId = (v: unknown): v is SapHelperId => SAP_HELPER_FILES.some((h) => h.id === v);

export const sapGuiDownloadHref = (v: SapGuiVersion) => `/api/downloads/sap-gui?v=${v}`;
export const sapHelperDownloadHref = (id: SapHelperId) => `/api/downloads/sap-gui-helper?f=${id}`;
export const sapGuiGuideHref = (v: SapGuiVersion) => `/api/sap-gui/guide/${v}`;
export const sapGuiGuideFileName = (v: SapGuiVersion) => `sap-gui-${v}-installation-guide.pdf`;

/** The SAP GUI Installation type: any type whose name has "sap gui install" in it. */
export function isSapGuiInstallIncidentType(typeName?: string | null): boolean {
  return String(typeName ?? "").toLowerCase().includes("sap gui install");
}

/** The versions the person may choose on this Windows: Windows 7 has one (7.30); Windows 8 / 8.1 / 10 / 11 have all three (the owner, 2026-12-13). */
export function versionsFor(os: WindowsVersion): SapGuiVersion[] {
  if (os === "win7") return ["730"];
  if (os === "win8" || os === "win10_11") return ["750", "770", "730"];
  return [];
}

/** The version that is chosen without asking (Windows 7), or what the person picked. */
export function chosenVersion(a: Pick<SapGuiAnswers, "os" | "version">): "" | SapGuiVersion {
  const allowed = versionsFor(a.os);
  if (allowed.length === 1) return allowed[0];
  return a.version && allowed.includes(a.version) ? a.version : "";
}

export type SapGuiStage = "os" | "programs" | "folder" | "restart" | "version" | "winrar" | "jre" | "download" | "install" | "done";

/** Where the person is: the first thing not yet answered. The screen shows every stage up to this one. */
export function sapGuiStage(a: SapGuiAnswers): SapGuiStage {
  if (!a.os) return "os";
  if (!a.programs) return "programs";
  if (!a.folder) return "folder";
  if (!a.restarted) return "restart";
  const v = chosenVersion(a);
  if (!v) return "version";
  if (SAP_GUI_VERSIONS[v].needsWinrar && !a.winrar) return "winrar";
  if (SAP_GUI_VERSIONS[v].needsJre && !a.jre) return "jre";
  if (!a.downloaded) return "download";
  if (!a.outcome) return "install";
  return "done";
}

const SKIPPED: NeedTriage = { ready: true, advice: false, summaryLines: [] };
const HEAD = "=== SAP GUI Installation Check (Sequential Log) ===";

/** What the form needs: `ready` = the person goes on to raise it, `advice` = the problem is solved (no incident). */
export function sapGuiTriage(a: SapGuiAnswers): NeedTriage {
  if (a.skipped) return { ...SKIPPED, summaryLines: [HEAD, "1. Check: The person skipped the self-check and raised the incident directly.", "RESULT: Self-check skipped by the person."] };
  const stage = sapGuiStage(a);
  if (a.outcome === "login_page") return { ready: false, advice: true, summaryLines: [] };
  if (stage !== "done") return { ready: false, advice: false, summaryLines: [] };

  const v = chosenVersion(a) as SapGuiVersion;
  const info = SAP_GUI_VERSIONS[v];
  const lines = [
    HEAD,
    `1. Windows version: ${WINDOWS_VERSION_LABEL[a.os as Exclude<WindowsVersion, "">]}`,
    a.os === "win7"
      ? `2. Old SAP programs (SAP GUI for Windows and the 3 "Microsoft redistributable runtime DLLs" of publisher SAP): ${a.programs === "none" ? "None of them was in the list" : "Every one that was in the list was uninstalled one after another"}`
      : `2. Old SAP programs (the program, or the two, whose name starts with SAP, left by an earlier SAP GUI 7.50 / 7.70, and the 4 programs of an earlier SAP GUI 7.30): ${a.programs === "none" ? "None of them was in the list" : "Every one that was in the list was uninstalled one after another"}`,
    `3. SAP folder in C:\\Program Files (x86): ${a.folder === "absent" ? "Not present" : "Was present and was deleted by hand"}`,
    "4. PC restarted after the clean-up: Yes",
    `5. Version chosen: ${info.label}${versionsFor(a.os).length === 1 ? " (the only choice for Windows 7)" : ""}`,
  ];
  let n = 6;
  if (info.needsWinrar) lines.push(`${n++}. WinRAR (to unzip the .rar file of ${info.short}): ${a.winrar === "present" ? "Already in the list of programs" : "Was not in the list; installed by the person before the installation"}`);
  if (info.needsJre) lines.push(`${n++}. Java (JRE) for ${info.short}: ${a.jre === "present" ? "Already in the list of programs" : "Was not in the list; installed by the person before the installation"}`);
  lines.push(`${n++}. Installer: ${info.fileName} downloaded into a temp folder`);
  lines.push(`${n++}. Installation guide followed: Yes`);
  lines.push(`${n++}. Check after the installation: the shortcut ${SAP_LOGON_SHORTCUT} on the Desktop, the 4 options under ${SAP_LOGON_TAB}, double-click on ECC Production: done`);
  lines.push(`RESULT: The steps were done as in the guide but the SAP sign-in page does not appear. The person raised the incident for help.`);
  return { ready: true, advice: false, summaryLines: lines };
}
