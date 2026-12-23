"use client";

// components/raise/guide/AppInstalledGuideModal.tsx
//
// "HOW TO FIND OUT IF A PROGRAM IS ALREADY ON THE PC" (the owner, 2026-12-13): open the list of programs with appwiz.cpl; look carefully for the program. Written once for any program the installation needs (WinRAR, Java): give it the program (lib/sap-gui.ts SAP_PREREQ_APPS).
// Step 1 (the Run box) is the shared one (OPEN_PROGRAMS_LIST_STEP). Step 2 is the owner's real picture of a list that has both programs, with the row of THIS program marked (WinRAR 7.23 (64-bit), Java 8 Update 111): the person sees what the row looks like. The marks are in lib/guide-marks.json.

import { ListChecks } from "lucide-react";
import { Alert } from "@/components/ui";
import { guideImage } from "@/lib/guide-marks";
import { SAP_PREREQ_APPS, type SapPrereqAppId } from "@/lib/sap-gui";
import { OPEN_PROGRAMS_LIST_STEP } from "./InstalledProgramsGuideModal";
import { StepGuideModal } from "./StepGuideModal";
import type { GuideStep } from "./types";
import { ENLARGE_HINT } from "./hints";

/** Which mark of the picture own-prereq-730 is the row of the program. */
const MARK_OF: Record<SapPrereqAppId, number> = { jre: 0, winrar: 1 };

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const appInstalledPictures = ({ app }: { app: SapPrereqAppId }) => [OPEN_PROGRAMS_LIST_STEP.imageSrc, guideImage("own-prereq-730", [MARK_OF[app]]).imageSrc];

export function AppInstalledGuideModal({ open, onOpenChange, app }: { open: boolean; onOpenChange: (open: boolean) => void; app: SapPrereqAppId }) {
  const a = SAP_PREREQ_APPS.find((x) => x.id === app)!;
  const steps: GuideStep[] = [
    OPEN_PROGRAMS_LIST_STEP,
    {
      step: 2,
      title: `Look for ${a.appName} in the list`,
      badgeClass: "bg-gradient-to-br from-emerald-500 to-green-600 text-white ring-2 ring-emerald-300/70 dark:ring-emerald-400/50",
      ...guideImage("own-prereq-730", [MARK_OF[app]]),
      imageAlt: `The list of installed programs with the row ${a.listedAs} marked`,
      caption: (
        <>
          On this PC the row is <strong>{a.listedAs}</strong>. On yours the number may be different, but the name starts with <strong>{a.appName}</strong>. If you can see such a row, {a.appName} is already installed.
        </>
      ),
    },
  ];
  return (
    <StepGuideModal
      open={open}
      onOpenChange={onOpenChange}
      title={`Is ${a.appName} already on this PC?`}
      icon={<ListChecks className="size-5" />}
      description={`Open the list of programs and look for ${a.appName}. ${ENLARGE_HINT}`}
      steps={steps}
      introScrolls
      intro={
        <Alert tone="info">
          The list shows every program on this PC. Look under the letter <strong>{a.letter}</strong> if the list is in A to Z order, and read the names <strong>carefully</strong>. If you see <strong>{a.appName}</strong>, it is already installed. If you do not see it, it is not installed.
        </Alert>
      }
      footerNote="Now go back to the previous page and answer the question."
    />
  );
}
