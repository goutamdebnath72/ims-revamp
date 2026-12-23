"use client";

// components/raise/guide/InstalledProgramsGuideModal.tsx
//
// "HOW TO OPEN THE LIST OF INSTALLED PROGRAMS AND UNINSTALL ONE", in 3 pictures (Run box -> programs list -> right-click Uninstall). Used by the Chrome check (ChromeUninstallGuideModal).
// Works the same on Windows 7, 8, 10 and 11 (appwiz.cpl is the old Control Panel list). The pictures 2 and 3 show Google Chrome (every other program is blurred, they come from a real PC), so another program does NOT use them: the SAP programs have their own guide with their own picture (SapProgramsGuideModal). Step 1 (the Run box) is the same for every program and is shared: OPEN_PROGRAMS_LIST_STEP.
// Pictures: public/images/uninstall-guide/. A new use is a new `program` description, no layout code (the layout is StepGuideModal).

import { Trash2 } from "lucide-react";
import { KeyCap, WindowsKey } from "@/components/ui";
import { CopyChip } from "./CopyChip";
import { StepGuideModal } from "./StepGuideModal";
import type { GuideStep } from "./types";
import { ENLARGE_HINT } from "./hints";

/** What the person is looking for in the list. */
export interface ProgramToRemove {
  /** The title of the pop-up. */
  title: string;
  /** Step 2: what to look for ("Google Chrome"). */
  find: React.ReactNode;
  /** Step 2: a sentence on how the list is ordered / the picture, when it helps. */
  findExtra?: React.ReactNode;
  /** Step 3: what to right-click ("Google Chrome"). */
  target: React.ReactNode;
  /** Step 3: what comes after Uninstall. */
  after?: React.ReactNode;
  footerNote: string;
}

const BADGE_CYAN = "bg-gradient-to-br from-cyan-500 to-teal-600 text-white ring-2 ring-cyan-300/70 dark:ring-cyan-400/50";
const BADGE_AMBER = "bg-gradient-to-br from-amber-500 to-orange-500 text-white ring-2 ring-amber-300/70 dark:ring-amber-400/50";
const BADGE_ROSE = "bg-gradient-to-br from-rose-500 to-pink-600 text-white ring-2 ring-rose-300/70 dark:ring-rose-400/50";

/** Step 1 of every "uninstall a program" guide: open the list with the Run box (the picture shows no program). */
export const OPEN_PROGRAMS_LIST_STEP: GuideStep = {
  step: 1,
  title: "Open the Programs List",
  badgeClass: BADGE_CYAN,
  imageSrc: "/images/uninstall-guide/step-1-run-appwiz.jpg",
  imageAlt: "Windows Run box with appwiz.cpl typed in the Open field",
  imageWidth: 571,
  imageHeight: 345,
  marks: [
    { x: 92, y: 164, w: 459, h: 40, pointer: false },
    { x: 160, y: 269, w: 122, h: 43 },
  ],
  caption: (
    <>
      Press <WindowsKey size="sm" /> + <KeyCap size="sm">R</KeyCap> together, type{" "}
      <code className="rounded bg-cyan-500/18 px-1.5 py-0.5 font-mono font-bold text-cyan-800 dark:text-cyan-300">appwiz.cpl</code> and click{" "}
      <span className="font-bold text-cyan-700 dark:text-cyan-300">OK</span>.
    </>
  ),
};

/** The "Click to copy" box above the steps. */
export const PROGRAMS_LIST_COPY_BOX = (
  <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-panel/70 px-3.5 py-2.5">
    <span className="text-[0.75rem] font-bold text-ink-soft">Click to copy:</span>
    <CopyChip label="Command" value="appwiz.cpl" />
  </div>
);

function stepsFor(p: ProgramToRemove): GuideStep[] {
  return [
    OPEN_PROGRAMS_LIST_STEP,
    {
      step: 2,
      title: p.find === "Google Chrome" ? "Find Google Chrome" : "Find the program",
      badgeClass: BADGE_AMBER,
      imageSrc: "/images/uninstall-guide/step-2-programs-list.jpg",
      imageAlt: "Uninstall or change a program window with Google Chrome visible in the list of installed programs",
      imageWidth: 1600,
      imageHeight: 692,
      marks: [{ x: 236, y: 354, w: 1190, h: 30 }],
      caption: (
        <>
          The <strong>Uninstall or change a program</strong> window opens with the list of programs installed on this PC. Scroll down until you see{" "}
          <span className="rounded bg-amber-500/18 px-1.5 py-0.5 font-bold text-amber-800 dark:text-amber-300">{p.find}</span>.
          {p.findExtra && <> {p.findExtra}</>}
        </>
      ),
    },
    {
      step: 3,
      title: "Right-click and Uninstall",
      badgeClass: BADGE_ROSE,
      imageSrc: "/images/uninstall-guide/step-3-right-click-uninstall.jpg",
      imageAlt: "Right-clicking a program in the programs list shows a small Uninstall option",
      imageWidth: 1390,
      imageHeight: 702,
      marks: [{ x: 106, y: 395, w: 228, h: 44 }],
      caption: (
        <>
          <strong>Right-click</strong> on <strong>{p.target}</strong> and select{" "}
          <span className="rounded bg-rose-500/18 px-1.5 py-0.5 font-bold text-rose-800 dark:text-rose-300">Uninstall</span> from the small box that appears.
          {p.after && <> {p.after}</>}
        </>
      ),
    },
  ];
}

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const installedProgramsPictures = ({ program }: { program: ProgramToRemove }) => stepsFor(program).map((s) => s.imageSrc);

export function InstalledProgramsGuideModal({ open, onOpenChange, program }: { open: boolean; onOpenChange: (open: boolean) => void; program: ProgramToRemove }) {
  return (
    <StepGuideModal
      open={open}
      onOpenChange={onOpenChange}
      title={program.title}
      icon={<Trash2 className="size-5" />}
      description={`Follow the 3 visual steps below. They work on Windows 7, 8, 10 and 11 (the pictures are from Windows 11, yours may look a little different). ${ENLARGE_HINT}`}
      steps={stepsFor(program)}
      intro={PROGRAMS_LIST_COPY_BOX}
      footerNote={program.footerNote}
    />
  );
}
