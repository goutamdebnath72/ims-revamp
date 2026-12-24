// lib/sap-gui.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/sap-gui.test.ts
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { SAP_LANDSCAPE_SILENT, SAP_ERROR88_NETWORK, SAP_ERROR88_NETWORK_BAD, SAP_SECURITY_SETTINGS_PICTURES, SAP_LOGON_EXE_SILENT, SAP_LOGON_EXE_64BIT, INITIAL_SAP_GUI_ANSWERS as A, SAP_HELPER_FILES, SAP_LOGON_INI_FOLDER, SAP_FOLDER_PATH, SAP_LOGON_SHORTCUT, SAP_LOGON_TAB, SAP_LOGON_OPTIONS, SAP_PROGRAMS_WIN7, SAP_PREREQ_FILES, isSapPrereqId, sapPrereqFilesOf, sapPrereqDownloadHref, sapMayHaveEarlier750or770, isSapHelperId, chosenVersion, isSapGuiInstallIncidentType, sapGuiStage, sapGuiTriage, versionsFor, SAP_GUI_VERSIONS, type SapGuiAnswers } from "./sap-gui";
import { parseDescription } from "./raise-journey";

const done = (over: Partial<SapGuiAnswers> = {}): SapGuiAnswers => ({ ...A, os: "win10_11", programs: "removed", folder: "deleted", restarted: true, version: "750", winrar: "present", downloaded: true, outcome: "help", ...over });

test("the type is found by its name and no other type is taken for it", () => {
  assert.equal(isSapGuiInstallIncidentType("SAP GUI INSTALLATION"), true);
  assert.deepEqual(["SAP PORTAL", "ILINK INSTALLATION", "SAP CONNECTIVITY", "", null].map(isSapGuiInstallIncidentType), [false, false, false, false, false]);
});

test("Windows 7 has one choice; Windows 8, 10 and 11 have all three", () => {
  assert.deepEqual(versionsFor("win7"), ["730"]);
  assert.deepEqual(versionsFor("win10_11"), ["750", "770", "730"]);
  assert.deepEqual(versionsFor("win8"), ["750", "770", "730"], "7.30 can also be installed on Windows 8 / 10 / 11");
  assert.deepEqual(versionsFor(""), []);
  assert.equal(chosenVersion({ os: "win7", version: "" }), "730");
  assert.equal(chosenVersion({ os: "win7", version: "770" }), "730", "an old pick never overrides the only choice");
  assert.equal(chosenVersion({ os: "win10_11", version: "730" }), "730", "7.30 may also be chosen on Windows 10 / 11");
  assert.equal(chosenVersion({ os: "win7", version: "750" }), "730", "7.50 is never chosen on Windows 7");
  assert.equal(chosenVersion({ os: "win10_11", version: "770" }), "770");
});

test("the stages come in the owner's order, and each waits for the one before", () => {
  assert.equal(sapGuiStage(A), "os");
  assert.equal(sapGuiStage({ ...A, os: "win10_11" }), "programs");
  assert.equal(sapGuiStage({ ...A, os: "win10_11", programs: "none" }), "folder");
  assert.equal(sapGuiStage({ ...A, os: "win10_11", programs: "none", folder: "absent" }), "restart");
  assert.equal(sapGuiStage({ ...A, os: "win10_11", programs: "none", folder: "absent", restarted: true }), "version");
  assert.equal(sapGuiStage({ ...A, os: "win7", programs: "none", folder: "absent", restarted: true }), "download", "Windows 7 needs no choice and no Java");
  assert.equal(sapGuiStage(done({ version: "770", winrar: "" })), "winrar", "7.70 needs WinRAR first");
  assert.equal(sapGuiStage(done({ version: "770" })), "jre", "then Java");
  assert.equal(sapGuiStage(done({ version: "770", jre: "present", downloaded: false })), "download");
  assert.equal(sapGuiStage(done({ outcome: "" })), "install");
  assert.equal(sapGuiStage(done()), "done");
});

test("Windows 8 / 8.1 goes through the same steps as Windows 10 / 11 and may choose any of the three versions", () => {
  assert.equal(sapGuiStage({ ...A, os: "win8" }), "programs");
  assert.deepEqual(versionsFor("win10_11"), versionsFor("win8"));
  assert.equal(sapGuiStage({ ...A, os: "win10_11", programs: "none", folder: "absent", restarted: true }), "version");
  assert.equal(sapGuiStage({ ...A, os: "win8", programs: "none", folder: "absent", restarted: true, version: "730", downloaded: true }), "install", "7.30 on Windows 8 needs no Java");
});

test("only Windows 8 / 10 / 11 may have had an earlier 7.50 / 7.70; Windows 7 only had 7.30", () => {
  assert.equal(sapMayHaveEarlier750or770("win7"), false);
  assert.equal(sapMayHaveEarlier750or770("win8"), true);
  assert.equal(sapMayHaveEarlier750or770("win10_11"), true);
  assert.equal(sapMayHaveEarlier750or770(""), false);
});

test("the SAP sign-in page appears: no incident (advice), nothing in the log", () => {
  assert.deepEqual(sapGuiTriage(done({ outcome: "login_page" })), { ready: false, advice: true, summaryLines: [] });
});

test("an unfinished check is not ready", () => {
  assert.equal(sapGuiTriage(done({ outcome: "" })).ready, false);
  assert.equal(sapGuiTriage({ ...A, os: "win7" }).ready, false);
});

test("the sign-in page does not appear: ready, and the log is in the description in the one shape the incident page reads", () => {
  const t = sapGuiTriage(done({ version: "770", jre: "installed" }));
  assert.equal(t.ready, true);
  const p = parseDescription(`My words\n\n${t.summaryLines.join("\n")}`);
  assert.equal(p.text, "My words");
  assert.equal(p.checks.length, 1);
  assert.equal(p.checks[0].kind, "sapgui");
  const flat = p.checks[0].steps.map((s) => `${s.label}: ${s.detail}`).join("\n");
  assert.match(flat, /Windows version: Windows 10 \/ Windows 11/);
  assert.match(flat, /Version chosen: SAP GUI 7\.70/);
  assert.match(flat, /Java \(JRE\) for 7\.70: Was not in the list; installed by the person/);
  assert.match(flat, /sapgui770\.rar/);
  assert.match(p.checks[0].result, /sign-in page does not appear/);
});

test("the Windows 7 log says the version was the only choice, and has no Java line", () => {
  const t = sapGuiTriage({ ...A, os: "win7", programs: "none", folder: "absent", restarted: true, downloaded: true, outcome: "help" });
  const log = t.summaryLines.join("\n");
  assert.match(log, /SAP GUI 7\.30 \(the only choice for Windows 7\)/);
  assert.doesNotMatch(log, /Java/);
});

test("skipping the check raises it directly and says so", () => {
  const t = sapGuiTriage({ ...A, skipped: true });
  assert.equal(t.ready, true);
  assert.match(t.summaryLines.join("\n"), /skipped/);
});

test("only 7.70 needs Java", () => {
  assert.deepEqual(Object.values(SAP_GUI_VERSIONS).filter((v) => v.needsJre).map((v) => v.id), ["770"]);
});

test("SAPUILandscape.exe and SAPLIFELINE.exe are never a must; the Security Settings (before SAPLIFELINE) belong to 7.50 and 7.70 only", () => {
  assert.equal(SAP_GUI_VERSIONS["730"].needsSecuritySettings, false);
  assert.equal(SAP_GUI_VERSIONS["750"].needsSecuritySettings, true);
  assert.equal(SAP_GUI_VERSIONS["770"].needsSecuritySettings, true);
  const log730 = sapGuiTriage({ ...A, os: "win7", programs: "none", folder: "absent", restarted: true, downloaded: true, outcome: "help" }).summaryLines.join("\n");
  assert.doesNotMatch(log730, /SAPUILandscape|SAPLIFELINE/);
  const log750 = sapGuiTriage(done()).summaryLines.join("\n");
  assert.match(log750, /Check after the installation: the shortcut SAP Logon/);
  assert.doesNotMatch(log750, /SAPLIFELINE/);
});

test("three helper files: the Landscape, saplogon.exe (7.30 only, 4 options missing) and SAPLIFELINE (error 88); each is found by the start of its name", () => {
  assert.deepEqual(SAP_HELPER_FILES.map((h) => h.id), ["landscape", "logonini", "lifeline"]);
  assert.ok(isSapHelperId("logonini") && !isSapHelperId("other"));
  assert.equal(SAP_HELPER_FILES.find((h) => h.id === "logonini")!.filePrefix, "saplogon");
  assert.equal(SAP_HELPER_FILES.find((h) => h.id === "logonini")!.fileName, "saplogon.exe");
  assert.equal(SAP_LOGON_INI_FOLDER, "C:\\sap");
  assert.deepEqual(Object.values(SAP_GUI_VERSIONS).map((v) => [v.id, v.optionsFix]), [["730", "logonini"], ["750", "landscape"], ["770", "landscape"]], "saplogon.ini belongs to 7.30 only");
});

test("the SAP folder is in Program Files (x86) for every version; the shortcut is SAP Logon and the 4 options are under Connections", () => {
  assert.equal(SAP_FOLDER_PATH, "C:\\Program Files (x86)\\SAP");
  assert.equal(SAP_LOGON_SHORTCUT, "SAP Logon");
  assert.equal(SAP_LOGON_TAB, "Connections");
  assert.deepEqual([...SAP_LOGON_OPTIONS], ["BI Production", "ECC Production", "End User Training", "SCM Production"]);
  assert.match(sapGuiTriage(done()).summaryLines.join("\n"), /SAP folder in C:\\Program Files \(x86\)/);
});

test("Windows 7: the programs to uninstall are the 4 of the owner's list, and the PDF guides name the same ones", () => {
  assert.deepEqual(
    SAP_PROGRAMS_WIN7.map((p) => p.name),
    ["Microsoft redistributable runtime DLLs VS2005 SP1(x86)", "Microsoft redistributable runtime DLLs VS2008 SP1(x86)", "Microsoft redistributable runtime DLLs VS2010 SP1 (x86)", "SAP GUI for Windows 7.30"]
  );
  assert.ok(SAP_PROGRAMS_WIN7.every((p) => p.publisher === "SAP" || p.publisher === "SAP AG"), "only programs of publisher SAP; the Microsoft ones stay");
  const guides = readFileSync(new URL("../scripts/sap-gui-guides/guides.mjs", import.meta.url), "utf8");
  for (const p of SAP_PROGRAMS_WIN7) assert.ok(guides.includes(`"${p.name}", "${p.publisher}"`), `guides.mjs names ${p.name}`);
});

test("the log of the programs step follows the Windows version: 4 named programs on Windows 7, 'starts with SAP' on Windows 10 / 11", () => {
  const w7 = sapGuiTriage({ ...A, os: "win7", programs: "removed", folder: "absent", restarted: true, downloaded: true, outcome: "help" }).summaryLines.join("\n");
  const w10 = sapGuiTriage(done()).summaryLines.join("\n");
  assert.match(w7, /Microsoft redistributable runtime DLLs/);
  assert.match(w10, /name starts with SAP/);
  assert.match(w10, /earlier SAP GUI 7\.30/);
});

test("WinRAR is needed for 7.50 and 7.70 (they are .rar files) and not for 7.30; Java for 7.70 only", () => {
  assert.deepEqual(Object.values(SAP_GUI_VERSIONS).filter((v) => v.needsWinrar).map((v) => v.id), ["750", "770"]);
  assert.equal(sapGuiStage({ ...A, os: "win10_11", programs: "none", folder: "absent", restarted: true, version: "750" }), "winrar");
  assert.equal(sapGuiStage({ ...A, os: "win10_11", programs: "none", folder: "absent", restarted: true, version: "750", winrar: "installed" }), "download", "7.50 needs no Java");
  assert.equal(sapGuiStage({ ...A, os: "win10_11", programs: "none", folder: "absent", restarted: true, version: "730" }), "download", "7.30 is an .exe: no WinRAR, no Java");
  assert.match(sapGuiTriage(done({ winrar: "installed" })).summaryLines.join("\n"), /WinRAR \(to unzip the \.rar file of 7\.50\): Was not in the list; installed by the person/);
  assert.doesNotMatch(sapGuiTriage(done({ version: "730" })).summaryLines.join("\n"), /WinRAR/);
});

test("the two programs the installation needs are downloaded by their own ids, from the raise page", () => {
  assert.deepEqual(SAP_PREREQ_FILES.map((f) => f.id), ["winrar64", "winrar32", "jre"], "WinRAR has a 64-bit and a 32-bit installer");
  assert.ok(isSapPrereqId("winrar64") && isSapPrereqId("winrar32") && isSapPrereqId("jre") && !isSapPrereqId("landscape") && !isSapPrereqId("winrar"));
  assert.equal(sapPrereqDownloadHref("jre"), "/api/downloads/sap-gui-prereq?f=jre");
  assert.deepEqual(SAP_PREREQ_FILES.map((f) => f.filePrefix), ["winrar-x64", "wrar", "jre"]);
  assert.deepEqual(sapPrereqFilesOf("winrar").map((f) => f.fileName), ["winrar-x64-713.exe", "wrar401.exe"]);
});

test("the PDF guides say the same shortcut, tab, 4 options and folder as the screen", () => {
  const guides = readFileSync(new URL("../scripts/sap-gui-guides/guides.mjs", import.meta.url), "utf8");
  assert.ok(guides.includes(`const SAP_LOGON_SHORTCUT = "${SAP_LOGON_SHORTCUT}";`));
  assert.ok(guides.includes(`const SAP_LOGON_TAB = "${SAP_LOGON_TAB}";`));
  assert.ok(guides.includes(`const SAP_LOGON_OPTIONS = ${JSON.stringify([...SAP_LOGON_OPTIONS]).replace(/","/g, '", "')};`));
  for (const [k, v] of [["SAP_LANDSCAPE_SILENT", SAP_LANDSCAPE_SILENT], ["SAP_ERROR88_NETWORK", SAP_ERROR88_NETWORK], ["SAP_ERROR88_NETWORK_BAD", SAP_ERROR88_NETWORK_BAD]]) assert.ok(guides.includes(`const ${k} = "${v}";`), `guides.mjs says the same ${k}`);
  for (const key of Object.values(SAP_SECURITY_SETTINGS_PICTURES).flat()) assert.ok(guides.includes(`"${key}"`), `guides.mjs shows ${key}`);
  assert.ok(guides.includes(`const SAP_LOGON_EXE_SILENT = "${SAP_LOGON_EXE_SILENT}";`));
  assert.ok(guides.includes(`const SAP_LOGON_EXE_64BIT = "${SAP_LOGON_EXE_64BIT}";`));
  assert.ok(guides.includes(`const SAP_LOGON_INI_FOLDER = "${SAP_LOGON_INI_FOLDER.replace(/\\/g, "\\\\")}";`));
  assert.ok(guides.includes("Program Files (x86)"));
});
