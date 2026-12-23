"use client";

// components/raise/guide/SapProgramsGuideModal.tsx
//
// "HOW TO REMOVE THE OLD SAP PROGRAMS" of the SAP GUI Installation check: its OWN guide. It shows the exact program names (SapProgramList, from lib/sap-gui.ts) and the owner's REAL pictures of the Windows list (two PCs, one with SAP GUI 7.30 and one with 7.50, 2026-12-13) with the rows to remove marked.
// Step 1, the Run box that opens the list, is the same for every program and is shared (OPEN_PROGRAMS_LIST_STEP). The marks are in lib/guide-marks.json (guideImage), the same ones the PDF guides use.
// WINDOWS 7 (it can only have had 7.30): the 4 named programs (two pictures: the list is long, the rows are far apart). WINDOWS 8 / 10 / 11 (the owner: 7.30, 7.50 or 7.70 may have been installed): BOTH, the one program (rarely two) whose name starts with SAP that 7.50 / 7.70 leave, and the 4 programs of 7.30.

import { Trash2 } from "lucide-react";
import { Alert } from "@/components/ui";
import { guideImage } from "@/lib/guide-marks";
import { sapMayHaveEarlier750or770 } from "@/lib/sap-gui";
import type { WindowsVersion } from "@/lib/windows-version";
import { OPEN_PROGRAMS_LIST_STEP } from "./InstalledProgramsGuideModal";
import { SapProgramList } from "./SapProgramList";
import { StepGuideModal } from "./StepGuideModal";
import type { GuideStep } from "./types";
import { ENLARGE_HINT } from "./hints";

const BADGE_ROSE = "bg-gradient-to-br from-rose-500 to-pink-600 text-white ring-2 ring-rose-300/70 dark:ring-rose-400/50";
const BADGE_VIOLET = "bg-gradient-to-br from-violet-500 to-purple-600 text-white ring-2 ring-violet-300/70 dark:ring-violet-400/50";

const FIND = "Find the marked row. Click the word Name at the top of the list to put the names in order (click again to turn it round). Then ";

const STEP_750 = (step: number): GuideStep => ({
  step,
  title: "Earlier SAP GUI 7.50 or 7.70: the one program that starts with SAP",
  badgeClass: BADGE_VIOLET,
  ...guideImage("own-programs-750"),
  imageAlt: "The Uninstall or change a program list of a PC with SAP GUI 7.50: the row SAP GUI for Windows 7.50 (Patch 4) is marked",
  caption: (
    <>
      {FIND}<strong>right-click</strong> it and choose <strong>Uninstall</strong>. Follow the windows that appear until it is gone. Very rarely there is a second program whose name starts with SAP, just after it: uninstall that one too. Nothing else.
    </>
  ),
});

const STEPS_730 = (first: number): GuideStep[] => [
  {
    step: first,
    title: "Earlier SAP GUI 7.30: these two programs",
    badgeClass: BADGE_ROSE,
    ...guideImage("own-programs-730-a"),
    imageAlt: "The Uninstall or change a program list of a PC with SAP GUI 7.30: the rows Microsoft redistributable runtime DLLs VS2010 SP1 (x86) and SAP GUI for Windows 7.30 are marked",
    caption: (
      <>
        {FIND}<strong>right-click</strong> the marked programs, one after another, and choose <strong>Uninstall</strong>. Follow the windows that appear until each one is gone. (In this picture the list is in the order of the date. Yours may be in another order.)
      </>
    ),
  },
  {
    step: first + 1,
    title: "Earlier SAP GUI 7.30: and these two programs",
    badgeClass: BADGE_ROSE,
    ...guideImage("own-programs-730-b"),
    imageAlt: "The end of the same list: the rows Microsoft redistributable runtime DLLs VS2005 SP1(x86) and VS2008 SP1(x86), Publisher SAP, are marked",
    caption: (
      <>
        These two are farther down in the same list. Uninstall them the same way. Read the Publisher column: only the rows with the Publisher <strong>SAP</strong> or <strong>SAP AG</strong>. The Microsoft ones with a similar name (Publisher <strong>Microsoft Corporation</strong>) must stay.
      </>
    ),
  },
];

const stepsOf = (os: WindowsVersion): GuideStep[] => (sapMayHaveEarlier750or770(os) ? [OPEN_PROGRAMS_LIST_STEP, STEP_750(2), ...STEPS_730(3)] : [OPEN_PROGRAMS_LIST_STEP, ...STEPS_730(2)]);

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const sapProgramsPictures = ({ os = "win7" }: { os?: WindowsVersion }) => stepsOf(os).map((s) => s.imageSrc);

export function SapProgramsGuideModal({ open, onOpenChange, os = "win7" }: { open: boolean; onOpenChange: (open: boolean) => void; os?: WindowsVersion }) {
  const both = sapMayHaveEarlier750or770(os);
  const steps = stepsOf(os);
  return (
    <StepGuideModal
      open={open}
      onOpenChange={onOpenChange}
      title="Uninstall the old SAP programs"
      icon={<Trash2 className="size-5" />}
      description={`Uninstall the programs that are in your list, one after another. The pictures are from real PCs, yours may look a little different. ${ENLARGE_HINT}`}
      steps={steps}
      introScrolls
      intro={
        <div className="space-y-2.5">
          <SapProgramList os={os} />
          <Alert tone="warning">
            {both ? (
              <>Uninstall <strong>only</strong> what is written above. Every other program must stay, also a program whose Publisher is <strong>Microsoft Corporation</strong> (for example Microsoft Visual C++).</>
            ) : (
              <>Uninstall only these. A program whose Publisher is <strong>Microsoft Corporation</strong> (for example Microsoft Visual C++) must stay.</>
            )}
          </Alert>
        </div>
      }
      footerNote="When none of them is left in the list, go back to the previous page and answer the question."
    />
  );
}
