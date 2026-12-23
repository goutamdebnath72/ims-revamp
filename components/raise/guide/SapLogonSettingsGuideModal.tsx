"use client";

// components/raise/guide/SapLogonSettingsGuideModal.tsx
//
// "THE SECURITY SETTINGS OF SAP LOGON" (SAP GUI 7.50 and 7.70 only). NOT a must: it is done only when double-clicking ECC Production shows "Logon balancing error 88", BEFORE SAPLIFELINE.exe is run (the owner, 2026-12-13).
// The four steps and their pictures are the ones of the PDF guides (the pictures are listed once in lib/sap-gui.ts, SAP_SECURITY_SETTINGS_PICTURES; the marks are in lib/guide-marks.json).

import { ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui";
import { guideImage } from "@/lib/guide-marks";
import { SAP_GUI_VERSIONS, SAP_LOGON_SHORTCUT, SAP_SECURITY_SETTINGS_PICTURES } from "@/lib/sap-gui";
import { StepGuideModal } from "./StepGuideModal";
import type { GuideStep } from "./types";
import { ENLARGE_HINT } from "./hints";

const BADGES = [
  "bg-gradient-to-br from-cyan-500 to-teal-600 text-white ring-2 ring-cyan-300/70 dark:ring-cyan-400/50",
  "bg-gradient-to-br from-amber-500 to-orange-500 text-white ring-2 ring-amber-300/70 dark:ring-amber-400/50",
  "bg-gradient-to-br from-violet-500 to-purple-600 text-white ring-2 ring-violet-300/70 dark:ring-violet-400/50",
  "bg-gradient-to-br from-emerald-500 to-green-600 text-white ring-2 ring-emerald-300/70 dark:ring-emerald-400/50",
] as const;

const NAME = "rounded bg-sky-500/15 px-1.5 py-0.5 font-bold text-sky-800 dark:text-sky-200";

const TEXTS: { title: string; alt: string; caption: React.ReactNode }[] = [
  {
    title: `Open the menu of ${SAP_LOGON_SHORTCUT}`,
    alt: "The SAP Logon window with the menu icon (three lines) at the top left corner marked",
    caption: <>Double-click <span className={NAME}>{SAP_LOGON_SHORTCUT}</span> on the Desktop. Click the <strong>menu icon</strong> (three lines) at the top left corner of its window.</>,
  },
  {
    title: "Choose Options",
    alt: "The menu with Options marked",
    caption: <>In the menu, click <span className={NAME}>Options...</span></>,
  },
  {
    title: "Open the security settings",
    alt: "The Options window: Security, Security Settings and the button Open Security Configuration are marked",
    caption: <>Double-click <span className={NAME}>Security</span>, then click <span className={NAME}>Security Settings</span>. Then click the button <span className={NAME}>Open Security Configuration</span>.</>,
  },
  {
    title: "Set the default action to Allow",
    alt: "The security configuration: Default Action set to Allow, with Apply and OK marked",
    caption: <>Next to <span className={NAME}>Default Action</span>, choose <strong>Allow</strong>. Then click <strong>Apply</strong>, and <strong>OK</strong>. Close {SAP_LOGON_SHORTCUT}.</>,
  },
];

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const sapLogonSettingsPictures = ({ version }: { version: "750" | "770" }) => SAP_SECURITY_SETTINGS_PICTURES[version].map((key) => guideImage(key).imageSrc);

export function SapLogonSettingsGuideModal({ open, onOpenChange, version }: { open: boolean; onOpenChange: (open: boolean) => void; version: "750" | "770" }) {
  const steps: GuideStep[] = SAP_SECURITY_SETTINGS_PICTURES[version].map((key, i) => ({
    step: i + 1,
    title: TEXTS[i].title,
    badgeClass: BADGES[i],
    ...guideImage(key),
    imageAlt: TEXTS[i].alt,
    caption: TEXTS[i].caption,
  }));
  return (
    <StepGuideModal
      open={open}
      onOpenChange={onOpenChange}
      title="Security settings of SAP Logon"
      icon={<ShieldCheck className="size-5" />}
      description={`For ${SAP_GUI_VERSIONS[version].label}. The pictures are from a real PC. ${ENLARGE_HINT}`}
      steps={steps}
      introScrolls
      intro={<Alert tone="info">Do these settings only if double-clicking ECC Production shows <strong>Logon balancing error 88</strong> and the proxy, dsp.com and the Internet are all fine. Do them <strong>before</strong> you run SAPLIFELINE.exe.</Alert>}
      footerNote="Now go back to the previous page and run SAPLIFELINE.exe."
    />
  );
}
