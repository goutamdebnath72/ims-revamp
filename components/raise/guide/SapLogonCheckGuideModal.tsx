"use client";

// components/raise/guide/SapLogonCheckGuideModal.tsx
//
// "THE CHECK AFTER THE INSTALLATION" with the owner's real pictures (2026-12-13): the shortcut SAP Logon on the Desktop -> the window shows 4 options under the tab Connections -> double-click ECC Production -> the SAP sign-in page.
// For SAP GUI 7.30 a 4th step shows the folder C:\sap with saplogon.ini (what saplogon.exe makes when the 4 options are missing); 7.50 and 7.70 have no saplogon.ini, so for them the same case is told in the box above the steps.
// The words come from lib/sap-gui.ts (SAP_LOGON_SHORTCUT, SAP_LOGON_TAB, SAP_LOGON_OPTIONS), the marks from lib/guide-marks.json: the PDF guides say and show the same.

import { MousePointerClick } from "lucide-react";
import { Alert } from "@/components/ui";
import { guideImage } from "@/lib/guide-marks";
import { SAP_ERROR88_NETWORK, SAP_GUI_VERSIONS, SAP_LANDSCAPE_SILENT, SAP_LOGON_EXE_64BIT, SAP_LOGON_EXE_SILENT, SAP_LOGON_INI_FOLDER, SAP_LOGON_OPTIONS, SAP_LOGON_SHORTCUT, SAP_LOGON_TAB, type SapGuiVersion } from "@/lib/sap-gui";
import { StepGuideModal } from "./StepGuideModal";
import type { GuideStep } from "./types";
import { ENLARGE_HINT } from "./hints";

const BADGE = {
  cyan: "bg-gradient-to-br from-cyan-500 to-teal-600 text-white ring-2 ring-cyan-300/70 dark:ring-cyan-400/50",
  amber: "bg-gradient-to-br from-amber-500 to-orange-500 text-white ring-2 ring-amber-300/70 dark:ring-amber-400/50",
  violet: "bg-gradient-to-br from-violet-500 to-purple-600 text-white ring-2 ring-violet-300/70 dark:ring-violet-400/50",
  emerald: "bg-gradient-to-br from-emerald-500 to-green-600 text-white ring-2 ring-emerald-300/70 dark:ring-emerald-400/50",
} as const;

const NAME = "rounded bg-sky-500/15 px-1.5 py-0.5 font-bold text-sky-800 dark:text-sky-200";

const STEPS: GuideStep[] = [
  {
    step: 1,
    title: `Double-click the shortcut ${SAP_LOGON_SHORTCUT} on the Desktop`,
    badgeClass: BADGE.cyan,
    ...guideImage("own-logon-icon"),
    imageAlt: "The Desktop shortcut SAP Logon: a blue and yellow icon with the name SAP Logon under it",
    caption: (
      <>
        Look on the <strong>Desktop</strong> for the shortcut named <span className={NAME}>{SAP_LOGON_SHORTCUT}</span>. Double-click it. If you cannot find it, answer <strong>No</strong> to the question below and raise the incident.
      </>
    ),
  },
  {
    step: 2,
    title: `The 4 options are under ${SAP_LOGON_TAB}`,
    badgeClass: BADGE.amber,
    ...guideImage("own-logon-list"),
    imageAlt: `The SAP Logon window: the tab ${SAP_LOGON_TAB} on the left is marked and the 4 options ${SAP_LOGON_OPTIONS.join(", ")} are marked in the list`,
    caption: (
      <>
        A small window opens. Click the tab <span className={NAME}>{SAP_LOGON_TAB}</span> on the left (the other tabs are Favorites and Shortcuts). The list must show <strong>4 options</strong>: {SAP_LOGON_OPTIONS.map((o, i) => (
          <span key={o}>{i > 0 && ", "}<strong>{o}</strong></span>
        ))}. In this picture the window is from SAP GUI 7.50. In 7.30 it looks a little different, but the 4 options are the same.
      </>
    ),
  },
  {
    step: 3,
    title: "Double-click ECC Production",
    badgeClass: BADGE.violet,
    ...guideImage("own-logon-ecc"),
    imageAlt: "The list of connections with the row ECC Production marked",
    caption: (
      <>
        Double-click <span className={NAME}>ECC Production</span>. The <strong>SAP sign-in page</strong> must open. You do not have to sign in now.
      </>
    ),
  },
];

const STEP_INI: GuideStep = {
  step: 4,
  title: "If the 4 options are missing (SAP GUI 7.30)",
  badgeClass: BADGE.emerald,
  ...guideImage("own-csap-folder"),
  imageAlt: "The folder C:\\sap with the files saplogon.ini and SapLogonTree.xml; the folder name and saplogon.ini are marked",
  caption: (
    <>
      Download <strong>saplogon.exe</strong> (from the page below the question) and double-click it. It puts the file <strong>saplogon.ini</strong> in the folder <span className={NAME}>{SAP_LOGON_INI_FOLDER}</span> on drive C: (the folder is made if it is not there). {SAP_LOGON_EXE_SILENT} <strong>{SAP_LOGON_EXE_64BIT}</strong> Open <strong>{SAP_LOGON_SHORTCUT}</strong> again: the 4 options are there. The file <strong>SapLogonTree.xml</strong> appears by itself.
    </>
  ),
};

const SAP_ERROR88_NETWORK_HINT = (
  <>If ECC Production shows <strong>Logon balancing error 88</strong>: {SAP_ERROR88_NETWORK} The page below tells what to do next.</>
);

const stepsOf = (version: SapGuiVersion) => (version === "730" ? [...STEPS, STEP_INI] : STEPS);

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const sapLogonCheckPictures = ({ version }: { version: SapGuiVersion }) => stepsOf(version).map((s) => s.imageSrc);

export function SapLogonCheckGuideModal({ open, onOpenChange, version }: { open: boolean; onOpenChange: (open: boolean) => void; version: SapGuiVersion }) {
  const steps = stepsOf(version);
  return (
    <StepGuideModal
      open={open}
      onOpenChange={onOpenChange}
      title={`Check that ${SAP_LOGON_SHORTCUT} works`}
      icon={<MousePointerClick className="size-5" />}
      description={`The last check of the installation of ${SAP_GUI_VERSIONS[version].label}. The pictures are from a real PC. ${ENLARGE_HINT}`}
      steps={steps}
      introScrolls
      intro={
        version === "730" ? (
          <Alert tone="info">If the 4 options are missing or the list is empty, the last step shows how to bring them back with saplogon.exe. {SAP_ERROR88_NETWORK_HINT}</Alert>
        ) : (
          <Alert tone="info">If the 4 options are missing or the list is empty, run <strong>SAPUILandscape.exe</strong> (right-click it, <strong>Run as administrator</strong>). {SAP_LANDSCAPE_SILENT} {SAP_ERROR88_NETWORK_HINT}</Alert>
        )
      }
      footerNote="Now go back to the previous page and answer the question."
    />
  );
}
