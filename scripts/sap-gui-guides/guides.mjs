// scripts/sap-gui-guides/guides.mjs
//
// THE WORDS OF THE THREE SAP GUI INSTALLATION GUIDES (7.30, 7.50, 7.70), written once. build.mjs turns them into the PDFs in assets/sap-gui-guides/.
// The English is kept short and simple on purpose: many readers are not fluent in English.
// Pictures: images/<key>.jpg (clean screenshots, no baked-in highlight). Where to click is in lib/guide-marks.json, in the picture's own pixels; the build draws the one signature mark
// (red border, light red tint, white edge, mouse pointer) from it, the same look as the proxy-settings guide in IMS.
// A step has: title, body (small HTML: <b>, <kbd>, <code>, <br>), img (a key), imgCaption, and optional callouts: tip / note / warn (text, small HTML).
// Download words: every file is downloaded from the Raise Incident page (type SAP GUI INSTALLATION) only; the guides name no other place.

export const HELP_LINE = "Need help? Raise an incident in IMS (type SAP GUI INSTALLATION) or ring the C&IT console on PAX 42046.";

// The helper files (the owner, 2026-12-13). All are downloaded from the Raise Incident page (type SAP GUI INSTALLATION) only, so the guides name no other download place:
//   SAPUILandscape.exe  needed on 7.50 and 7.70 only.
//   saplogon.exe        SAP GUI 7.30 ONLY, NOT a must: only if the 4 options in the SAP Logon window are missing or the list is empty. It is a self-extracting file that puts saplogon.ini in the folder SAP_LOGON_INI_FOLDER (directly on drive C:; only 7.30 uses that folder, 7.50 and 7.70 have no saplogon.ini; same constant in lib/sap-gui.ts).
//   SAPLIFELINE.exe     NOT a must: run as administrator it fills the hosts file of the PC. Only if the network is fine but double-clicking ECC Production shows "Logon balancing error 88".
// The words of the check after the installation (shortcut name, tab, 4 options) are the owner's pictures' words; lib/sap-gui.ts has the same ones (SAP_LOGON_SHORTCUT, SAP_LOGON_TAB, SAP_LOGON_OPTIONS) and a test keeps them equal.
const SAP_LOGON_INI_FOLDER = "C:\\sap";
const SAP_LOGON_EXE_SILENT = "No window opens and nothing is seen on the screen. It runs by itself and puts the file in place in a moment.";
const SAP_LOGON_EXE_64BIT = "saplogon.exe works only on 64-bit Windows. It will not run on 32-bit Windows.";
const SAP_LANDSCAPE_SILENT = "No window opens. It does its work invisibly. Wait a little, then open SAP Logon again and look at the 4 options.";
const SAP_ERROR88_NETWORK = "First make sure the proxy is set right (if your PC uses one). Then check that the website dsp.com opens, and that the Internet (for example Google) opens. The Internet opens only when the proxy is right and the network is up.";
const SAP_ERROR88_NETWORK_BAD = "If any of them does not open, the problem is the proxy or the network, not SAP. Raise an incident for it.";
const SAP_LOGON_SHORTCUT = "SAP Logon";
const SAP_LOGON_TAB = "Connections";
const SAP_LOGON_OPTIONS = ["BI Production", "ECC Production", "End User Training", "SCM Production"];
const LANDSCAPE = { name: "SAPUILandscape.exe", tag: "Only if the 4 options are missing", what: "7.50 and 7.70 only. Puts the DSP SAP systems (such as ECC Production) into SAP Logon. No window opens." };
const LOGON_EXE = { name: "saplogon.exe", tag: "Only if the 4 options are missing", what: `SAP GUI 7.30 only, 64-bit Windows only. It puts the file saplogon.ini in the folder ${SAP_LOGON_INI_FOLDER}, and the 4 options come back.` };
const LIFELINE = { name: "SAPLIFELINE.exe", tag: "Only for error 88", what: "Fixes “Logon balancing error 88”: it adds the SAP server names to the hosts file of the PC." };
const OPTIONS_FIX_730 = `<b>Only if the 4 options are missing or the list is empty:</b> download <b>saplogon.exe</b> from IMS (Raise Incident &gt; SAP GUI Installation) and double-click it. It puts the file <b>saplogon.ini</b> in the folder <code>${SAP_LOGON_INI_FOLDER}</code> on drive C: (the folder is made if it is not there). ${SAP_LOGON_EXE_SILENT} Then open ${SAP_LOGON_SHORTCUT} again.<br><b>Important:</b> ${SAP_LOGON_EXE_64BIT} To know your Windows, press <kbd>Windows</kbd> + <kbd>Pause/Break</kbd> and read <b>System type</b>. If it says <b>32-bit</b>, do not use this file: raise an incident in IMS (type SAP GUI INSTALLATION) or ring the C&amp;IT console on PAX 42046.`;
const OPTIONS_FIX_750_770 = `<b>Only if the 4 options are missing or the list is empty:</b> download <b>SAPUILandscape.exe</b> from IMS (Raise Incident &gt; SAP GUI Installation), right-click it and choose <b>Run as administrator</b>. ${SAP_LANDSCAPE_SILENT} This version does not use saplogon.ini.`;
const LIFELINE_DO = `download <b>SAPLIFELINE.exe</b> from IMS (Raise Incident &gt; SAP GUI Installation), right-click it and choose <b>Run as administrator</b>. It fills the hosts file of the PC. Then try ECC Production again.`;
const LIFELINE_STEP = (is730) => `<b>Only if</b> double-clicking <b>ECC Production</b> shows <b>Logon balancing error 88</b>: ${SAP_ERROR88_NETWORK} ${SAP_ERROR88_NETWORK_BAD}<br>If all of them open well, ${is730 ? LIFELINE_DO : `do <b>Part 4</b> (the security settings of ${SAP_LOGON_SHORTCUT}) first, and then ` + LIFELINE_DO}`;

// THE CHECK AFTER THE INSTALLATION (the owner, 2026-12-13): the shortcut SAP Logon on the Desktop -> double-click it -> the window must show 4 options under the tab Connections -> double-click ECC Production -> the SAP sign-in page must appear.
// Each check says what to do if it fails and shows the owner's real picture. The same four checks end every guide (only the fix of the missing options differs: 7.30 has saplogon.exe, the others SAPUILandscape.exe), so they are written once here.
const checkSteps = (is730) => [
  {
    html: `Look on the <b>Desktop</b> for the shortcut named <b>${SAP_LOGON_SHORTCUT}</b>. Double-click it.<br>If you cannot find the shortcut, raise an incident in IMS (type SAP GUI INSTALLATION).`,
    imgs: [{ img: "own-logon-icon", caption: `The shortcut ${SAP_LOGON_SHORTCUT} on the Desktop.` }],
  },
  {
    html: `A small window opens. Click the tab <b>${SAP_LOGON_TAB}</b> on the left. It must show <b>4 options</b>: ${SAP_LOGON_OPTIONS.map((o) => `<b>${o}</b>`).join(", ")}.<br>${is730 ? OPTIONS_FIX_730 : OPTIONS_FIX_750_770}`,
    imgs: [
      { img: "own-logon-list", caption: `The 4 options are under the tab ${SAP_LOGON_TAB} (the picture is from SAP GUI 7.50; in 7.30 the window looks a little different).` },
      ...(is730 ? [{ img: "own-csap-folder", caption: `After saplogon.exe: the folder ${SAP_LOGON_INI_FOLDER} holds saplogon.ini.` }] : []),
    ],
  },
  {
    html: `Double-click <b>ECC Production</b>. The <b>SAP sign-in page</b> must open.<br>${LIFELINE_STEP(is730)}`,
    imgs: [{ img: "own-logon-ecc", caption: "Double-click ECC Production." }],
  },
  { html: `The SAP sign-in page is on the screen? Then <b>the installation is complete</b>. You do not have to sign in now.` },
];

export const HELPERS_WITH_LANDSCAPE = {
  title: `Check that ${SAP_LOGON_SHORTCUT} works`,
  intro: "The installation is finished. Now check that SAP opens. The two small files are not a must: use each one only if the check written next to it fails.",
  files: [LANDSCAPE, LIFELINE],
  steps: checkSteps(false),
};

// PART 4 of the 7.50 and 7.70 guides (the owner, 2026-12-13): NOT a must. Only if double-clicking ECC Production shows "Logon balancing error 88": first the network is checked, then the security settings of SAP Logon (Default Action: Allow, the steps with pictures), then SAPLIFELINE.exe is run.
const ERROR88_PART = (settingsSteps) => [
  { title: "Check the proxy and the network first", html: `${SAP_ERROR88_NETWORK}<br>${SAP_ERROR88_NETWORK_BAD}<br>If all of them open well, go on with the next steps.` },
  ...settingsSteps,
  { title: "Run SAPLIFELINE.exe as administrator", html: `Now ${LIFELINE_DO}` },
];

export const HELPERS_OPTIONAL_ONLY = {
  title: `Check that ${SAP_LOGON_SHORTCUT} works`,
  intro: "The installation is finished. Now check that SAP opens. The two small files are not a must: use each one only if the check written next to it fails.",
  files: [LOGON_EXE, LIFELINE],
  steps: checkSteps(true),
};

// The programs to uninstall (the exact names of the Windows list, as the owner's own PC with SAP GUI 7.30 shows them: VS2005 and VS2008 have NO space before "(x86)"). The app has the same list in lib/sap-gui.ts (SAP_PROGRAMS_WIN7); a test keeps them equal.
const PROGRAMS_TO_REMOVE = [
  ["Microsoft redistributable runtime DLLs VS2005 SP1(x86)", "SAP"],
  ["Microsoft redistributable runtime DLLs VS2008 SP1(x86)", "SAP AG"],
  ["Microsoft redistributable runtime DLLs VS2010 SP1 (x86)", "SAP"],
  ["SAP GUI for Windows 7.30", "SAP AG"],
];
const PROGRAMS_HTML = PROGRAMS_TO_REMOVE.map(([name, pub], i) => `<br><b>${i + 1}. ${name}</b> (Publisher: ${pub})`).join("");

// THE PROGRAMS TO UNINSTALL, the same in all three guides (the owner, 2026-12-13: on Windows 8 / 10 / 11 the earlier SAP GUI may be any of the three versions, and 7.30 can be installed there too): what an earlier 7.50 / 7.70 leaves (ONE program whose name starts with SAP, very rarely two; on the owner's PC "SAP GUI for Windows 7.50 (Patch 4)", Publisher SAP SE) and what an earlier 7.30 leaves (the 4 named programs above). The owner's real pictures show them.
const PROGRAMS_BOTH_HTML = `Press <kbd>Windows</kbd> + <kbd>R</kbd>, type <code>appwiz.cpl</code>, press <b>OK</b>. An earlier SAP GUI may be 7.30, 7.50 or 7.70. Uninstall what is in the list (right-click, <b>Uninstall</b>), one after another. Every other program must stay.<br><b>Earlier 7.50 or 7.70:</b> one program whose name starts with <b>SAP</b>, for example <b>SAP GUI for Windows 7.50 (Patch 4)</b> (Publisher: SAP SE). Very rarely there are two.<br><b>Earlier 7.30:</b> ${PROGRAMS_HTML}`;
const PROGRAMS_IMGS = [
  { img: "own-programs-750", caption: "Earlier 7.50 or 7.70: the one program that starts with SAP." },
  { img: "own-programs-730-a", caption: "Earlier 7.30: these two programs (in this picture the list is in the order of the date)." },
  { img: "own-programs-730-b", caption: "Earlier 7.30: and these two, farther down the same list." },
];

// WinRAR (7.50 and 7.70 are .rar files; a 64-bit and a 32-bit installer) and Java (7.70): first look for the program in the list of programs; if it is not there, download it from IMS and install it. The picture is the owner's list with both rows; only the row of the program is marked (imgMarks).
const WINRAR_ITEM = {
  title: "Check that WinRAR is installed",
  html: `The installer is a .rar file, so <b>WinRAR</b> must be on the PC. In the list of programs (<code>appwiz.cpl</code>) look carefully for <b>WinRAR</b>.<br>If it is not there, download it from IMS (Raise Incident &gt; SAP GUI Installation) and install it. There are two files: <b>WinRAR for 64-bit Windows</b> (most PCs) and <b>WinRAR for 32-bit Windows</b>. To know which one: press <kbd>Windows</kbd> + <kbd>Pause/Break</kbd> (or open Settings &gt; System &gt; About) and read <b>System type</b>.`,
  imgs: [{ img: "own-prereq-730", imgMarks: [1], caption: "The row WinRAR in the list of programs (the number may be different on your PC)." }],
};
const JAVA_ITEM = {
  title: "Check that Java is installed",
  html: `SAP GUI 7.70 does not work without <b>Java</b>. In the same list look carefully for <b>Java</b>, for example <b>Java 8 Update 111</b>.<br>If it is not there, download <b>Java (JRE)</b> from IMS (Raise Incident &gt; SAP GUI Installation) and install it first.`,
  imgs: [{ img: "own-prereq-730", imgMarks: [0], caption: "The row Java in the list of programs (the number may be different on your PC)." }],
};

const NUMBER_WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight"];
/** The checks before the installation. 7.50 and 7.70 add the WinRAR check, 7.70 adds the Java check (extra.winrar, extra.jre); build.mjs counts the items for its words. */
const BEFORE_COMMON = (os, version, file, size, extra = {}) => {
  const items = [
    { title: "Check your Windows version", html: `Press <kbd>Windows</kbd> + <kbd>Pause/Break</kbd>, or open <b>Settings &gt; System &gt; About</b>. ${os}` },
    { title: "Uninstall the old SAP programs", html: PROGRAMS_BOTH_HTML, imgs: PROGRAMS_IMGS },
    {
      title: "Delete the SAP folder",
      html: `Open <b>This PC &gt; Local Disk (C:) &gt; Program Files (x86)</b>. Every SAP GUI version makes its folder there. If there is a folder named <b>SAP</b>, click it once to select it, then press <kbd>Shift</kbd> + <kbd>Delete</kbd> on the keyboard. This deletes the folder and everything inside it for good. Click <b>Yes</b> when Windows asks.<br>Uninstalling does not remove this folder, and a folder that stays behind stops the new installation. (If your PC has no folder named Program Files (x86), it is a 32-bit Windows: look in Program Files.)`,
      imgs: [{ img: "own-sap-folder", caption: "The folder SAP in Program Files (x86)." }],
    },
    { title: "Restart the PC", html: `Restart the computer once, so that the old installation is gone completely.` },
    ...(extra.winrar ? [WINRAR_ITEM] : []),
    ...(extra.jre ? [JAVA_ITEM] : []),
    { title: "Make a temp folder and download", html: `Create a new folder named <b>temp</b> on the Desktop. Download <b>${file}</b> (about ${size}) into it from IMS (Raise Incident &gt; SAP GUI Installation).` },
  ];
  return {
    title: "Before you start",
    intro: `Do these ${NUMBER_WORDS[items.length]} things first, in this order. They take about ten minutes and they stop most installation problems.`,
    items,
  };
};

export const GUIDES = [
  // =====================================================================  7.30
  {
    version: "730",
    short: "7.30",
    pdf: "sap-gui-730-installation-guide.pdf",
    title: "SAP GUI 7.30",
    subtitle: "Installation guide",
    forOs: "Windows 7, 8, 10 and 11",
    tagline: "The only version for Windows 7. On Windows 8, 10 and 11 you can also choose SAP GUI 7.50 or SAP GUI 7.70.",
    file: "SAPinstaller730.exe",
    size: "495 MB",
    before: BEFORE_COMMON("On <b>Windows 7</b> install <b>SAP GUI 7.30</b> (this guide): it is the only choice. On <b>Windows 8, 10 or 11</b> you can choose <b>SAP GUI 7.30</b> (this guide), <b>7.50</b> or <b>7.70</b>.", "730", "SAPinstaller730.exe", "495 MB"),
    uninstall: null,
    install: [
      { title: "Run the installer as administrator", html: `Open the <b>temp</b> folder. Right-click <b>SAPinstaller730.exe</b> and choose <b>Run as administrator</b>.`, img: "g730-003-007", imgCaption: "Right-click the file and choose Run as administrator." },
      { title: "Choose the folder for the files", html: `In <b>Destination folder</b>, choose <code>C:\\sap\\temp</code> from the list. Then click <b>Install</b>.`, img: "g730-003-008", imgCaption: "Destination folder: C:\\sap\\temp, then Install." },
      { title: "Wait for the files to be extracted", html: `The files are copied now. Please wait until the window closes by itself.`, img: "g730-004-009", imgCaption: "Extracting the installation files." },
      { title: "Start the installation wizard", html: `The SAP Front-End Installer opens. Click <b>Next</b>.`, img: "g730-004-010", imgCaption: "Welcome page of the SAP Front-End Installer." },
      { title: "Choose SAP GUI for Windows 7.30", html: `Select <b>SAP GUI for Windows 7.30 (Compilation 3)</b>, then click <b>Next</b>.`, img: "g730-005-011", imgCaption: "Select the SAP GUI for Windows 7.30 line." },
      { title: "Keep the target folder", html: `Do not change the target folder. Click <b>Next</b>.`, img: "g730-005-012", imgCaption: "Keep the target folder as it is." },
      { title: "Wait for the installation", html: `The installation runs now and can take a few minutes. Please do not close any window.`, img: "g730-005-013", imgCaption: "The installation is in progress." },
      { title: "Close the installer", html: `When you see <b>The installation of SAP products completed successfully</b>, click <b>Close</b>.`, img: "g730-006-014", imgCaption: "Installation complete: click Close." },
      { title: "Press any key", html: `A black window asks you to press a key. Press <b>any key</b> on the keyboard and the window will close.`, img: "g730-006-015", imgCaption: "Press any key to continue." },
    ],
    settings: null,
    helpers: HELPERS_OPTIONAL_ONLY,
  },
  // =====================================================================  7.50
  {
    version: "750",
    short: "7.50",
    pdf: "sap-gui-750-installation-guide.pdf",
    title: "SAP GUI 7.50",
    subtitle: "Installation guide",
    forOs: "Windows 8, 10 and 11",
    tagline: "For PCs with Windows 8, 10 or 11. You can choose SAP GUI 7.50 (this guide), SAP GUI 7.70 or SAP GUI 7.30.",
    file: "sapgui750.rar",
    size: "459 MB",
    before: BEFORE_COMMON("On <b>Windows 8, 10 or 11</b> you can install <b>SAP GUI 7.50</b> (this guide), <b>SAP GUI 7.70</b> or <b>SAP GUI 7.30</b>. On Windows 7 install SAP GUI 7.30.", "750", "sapgui750.rar", "459 MB", { winrar: true }),
    install: [
      { title: "Open the temp folder", html: `Open the <b>temp</b> folder on the Desktop. The file <b>sapgui750.rar</b> that you downloaded is there.`, img: "g750-000-temp", imgCaption: "The downloaded .rar file in the temp folder." },
      { title: "Unzip the downloaded file", html: `Right-click <b>sapgui750.rar</b> and choose <b>Extract Here</b> (WinRAR).`, img: "g750-001-000", imgCaption: "Right-click the archive and choose Extract Here." },
      { title: "Check what was created", html: `When it is finished, two new items appear in the same folder: the folder <b>sap gui 750</b> and the file <b>gui750_13-80001468.exe</b> (this is the patch, you need it later).`, img: "g750-001-001", imgCaption: "After extracting: the folder sap gui 750 and the patch file." },
      { title: "Start SapGuiSetup.exe as administrator", html: `Open the folder <b>sap gui 750</b>. Right-click <b>SapGuiSetup.exe</b> and choose <b>Run as administrator</b>.`, img: "g750-002-002", imgCaption: "SapGuiSetup.exe inside the folder sap gui 750." },
      { title: "Start the installation wizard", html: `The installation wizard opens. Click <b>Next</b>.`, img: "g750-002-003", imgCaption: "Click Next to begin." },
      { title: "Choose SAP GUI for Windows 7.50", html: `Tick <b>SAP GUI for Windows 7.50</b> and click <b>Next</b>.`, img: "g750-003-004", imgCaption: "Select SAP GUI for Windows 7.50, then Next.", warn: "If a <b>Java</b> error appears, install <b>JRE</b> first (download it from IMS, Raise Incident &gt; SAP GUI Installation). Then start again." },
      { title: "Keep the target folder", html: `Do not change the target folder. Click <b>Next</b>.`, img: "g750-003-005", imgCaption: "Keep the target folder as it is." },
      { title: "Wait for the installation", html: `The installation runs now and can take a few minutes. Please wait.`, img: "g750-004-006", imgCaption: "The installation is in progress." },
      { title: "Close and restart the PC", html: `When the wizard asks you to reboot, click <b>Close</b> and <b>restart the computer</b>.`, img: "g750-004-007", imgCaption: "Click Close, then restart the PC." },
      { title: "Run the patch as administrator", html: `After the restart, open the <b>temp</b> folder again. Right-click <b>gui750_13-80001468.exe</b> and choose <b>Run as administrator</b>.`, img: "g750-004-008", imgCaption: "Right-click the patch file gui750_13-80001468.exe." },
      { title: "Wait for the files to be extracted", html: `The patch files are being extracted. Please wait.`, img: "g750-005-009", imgCaption: "Extracting the patch." },
      { title: "Install the patch", html: `The patch wizard opens. Click <b>Next</b>.`, img: "g750-005-010", imgCaption: "Welcome to the SAP Front End patch wizard." },
      { title: "Close the wizard", html: `When you see <b>The deployment and reconfiguration of SAP products was successful</b>, click <b>Close</b>. The installation is complete. You can now open <b>SAP Logon</b> from the Desktop.`, img: "g750-005-011", imgCaption: "The patch is installed: click Close." },
    ],
    settings: ERROR88_PART([
      { title: "Open the menu of SAP Logon", html: `Double-click <b>SAP Logon</b> on the Desktop. Click the menu icon (three lines) at the top left corner of its window.`, img: "g750-007-014", imgCaption: "The menu icon at the top left of SAP Logon." },
      { title: "Choose Options", html: `In the menu, click <b>Options...</b>`, img: "g750-007-015", imgCaption: "Menu > Options." },
      { title: "Open the security settings", html: `Double-click <b>Security</b>, then click <b>Security Settings</b>. Then click the button <b>Open Security Configuration</b>.`, img: "g750-008-016", imgCaption: "Security > Security Settings > Open Security Configuration." },
      { title: "Set the default action to Allow", html: `Next to <b>Default Action</b>, choose <b>Allow</b>. Then click <b>Apply</b>, and <b>OK</b>. Close SAP Logon.`, img: "g750-008-017", imgCaption: "Default Action: Allow, then Apply and OK." },
    ]),
    helpers: HELPERS_WITH_LANDSCAPE,
  },
  // =====================================================================  7.70
  {
    version: "770",
    short: "7.70",
    pdf: "sap-gui-770-installation-guide.pdf",
    title: "SAP GUI 7.70",
    subtitle: "Installation guide",
    forOs: "Windows 8, 10 and 11",
    tagline: "For PCs with Windows 8, 10 or 11. The newest version. It needs Java (JRE) on the PC.",
    file: "sapgui770.rar",
    size: "535 MB",
    before: BEFORE_COMMON("On <b>Windows 8, 10 or 11</b> you can install <b>SAP GUI 7.70</b> (this guide), <b>SAP GUI 7.50</b> or <b>SAP GUI 7.30</b>. On Windows 7 install SAP GUI 7.30.", "770", "sapgui770.rar", "535 MB", { winrar: true, jre: true }),
    install: [
      { title: "Unzip the downloaded file", html: `Open the <b>temp</b> folder. Right-click <b>sapgui770.rar</b> and unzip it with WinRAR. A folder <b>sapgui770</b> is created. It holds two folders; open the one named <b>sap gui 770</b>.`, img: "g770-001-000", imgCaption: "Open the folder sap gui 770." },
      { title: "Start SapGuiSetup.exe as administrator", html: `In that folder, right-click <b>SapGuiSetup.exe</b> and choose <b>Run as administrator</b>.`, img: "g770-001-001", imgCaption: "SapGuiSetup.exe." },
      { title: "Start the installation wizard", html: `The wizard opens. Click <b>Next</b>.`, img: "g770-002-002", imgCaption: "Welcome page of the SAP Front-End Installer." },
      { title: "Choose SAP GUI for Windows 7.70", html: `Tick <b>SAP GUI for Windows 7.70</b> and click <b>Next</b>.`, img: "g770-002-003", imgCaption: "Select SAP GUI for Windows 7.70, then Next.", warn: "If a <b>Java</b> error appears, install <b>JRE</b> first (download it from IMS, Raise Incident &gt; SAP GUI Installation). Then start again." },
      { title: "Keep the target folder", html: `Do not change the target folder. Click <b>Next</b>.`, img: "g770-003-004", imgCaption: "Target folder: C:\\Program Files (x86)\\SAP\\FrontEnd." },
      { title: "Wait for the installation", html: `Please wait while the installation runs. It can take a few minutes.`, img: "g770-003-005", imgCaption: "The installation is in progress." },
      { title: "Close the installer and restart", html: `When you see <b>The deployment and reconfiguration of SAP products was successful</b>, click <b>Close</b>. Then <b>restart the computer</b>.`, img: "g770-004-006", imgCaption: "Installation complete: click Close." },
    ],
    settings: ERROR88_PART([
      { title: "Open the menu of SAP Logon", html: `After the restart, double-click <b>SAP Logon</b> on the Desktop. Click the menu icon (three lines) at the top left corner of its window.`, img: "g770-005-010", imgCaption: "The menu icon at the top left of SAP Logon." },
      { title: "Choose Options", html: `In the menu, click <b>Options...</b>`, img: "g770-006-011", imgCaption: "Menu > Options." },
      { title: "Open the security settings", html: `Double-click <b>Security</b>, then click <b>Security Settings</b>. Then click the button <b>Open Security Configuration</b>.`, img: "g770-006-012", imgCaption: "Security > Security Settings > Open Security Configuration." },
      { title: "Set the default action to Allow", html: `Next to <b>Default Action</b>, choose <b>Allow</b>. Then click <b>Apply</b>, and <b>OK</b>. Close SAP Logon.`, img: "g770-006-013", imgCaption: "Default Action: Allow, then Apply and OK." },
    ]),
    helpers: HELPERS_WITH_LANDSCAPE,
  },
];
