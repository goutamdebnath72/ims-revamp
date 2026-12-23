"use client";

// components/raise/guide/SapFolderGuideModal.tsx
//
// "HOW TO DELETE THE SAP FOLDER IN PROGRAM FILES (x86)": uninstalling the SAP programs does not remove the folder SAP (capital letters), and when it stays it BLOCKS the new SAP GUI installation (lib/sap-gui.ts). It is deleted by hand.
// EVERY SAP GUI version (7.30, 7.50, 7.70) makes this folder in C:\Program Files (x86), not in C:\Program Files (the owner, 2026-12-13). A 32-bit Windows has no "(x86)" folder: its folder is Program Files.
// One real picture (the owner's PC, Windows 11 dark theme), marked with the shared red mark from lib/guide-marks.json.

import { FolderX } from "lucide-react";
import { Alert, KeyCap } from "@/components/ui";
import { guideImage } from "@/lib/guide-marks";
import { SAP_FOLDER_PARENT } from "@/lib/sap-gui";
import { StepGuideModal } from "./StepGuideModal";
import type { GuideStep } from "./types";
import { ENLARGE_HINT } from "./hints";

const STEPS: GuideStep[] = [
  {
    step: 1,
    title: `Find the folder SAP in ${SAP_FOLDER_PARENT}`,
    badgeClass: "bg-gradient-to-br from-amber-500 to-orange-500 text-white ring-2 ring-amber-300/70 dark:ring-amber-400/50",
    ...guideImage("own-sap-folder"),
    imageAlt: `Windows Explorer showing This PC, Local Disk (C:), ${SAP_FOLDER_PARENT}, with the folder named SAP marked in the list`,
    caption: (
      <>
        Open <strong>This PC</strong> (or <strong>My Computer</strong>), then <strong>Local Disk (C:)</strong>, then <strong>{SAP_FOLDER_PARENT}</strong>. Look for a folder named{" "}
        <span className="rounded bg-amber-500/18 px-1.5 py-0.5 font-bold text-amber-800 dark:text-amber-300">SAP</span> (in capital letters).{" "}
        Click the folder once to <strong>select</strong> it. Then press <KeyCap size="sm">Shift</KeyCap> + <KeyCap size="sm">Delete</KeyCap> on the keyboard. This deletes the folder and everything inside it <strong>for good</strong>: it does not go to the Recycle Bin. Windows asks if you are sure: click <strong>Yes</strong>. If Windows asks for permission, click <strong>Continue</strong>. If there is no such folder, you have nothing to delete.
      </>
    ),
  },
];

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const sapFolderPictures = () => STEPS.map((s) => s.imageSrc);

export function SapFolderGuideModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <StepGuideModal
      open={open}
      onOpenChange={onOpenChange}
      title="Delete the SAP folder"
      icon={<FolderX className="size-5" />}
      description={`Uninstalling does not remove this folder, and a folder that stays behind stops the new installation. The picture is from a real PC, yours may look a little different. ${ENLARGE_HINT}`}
      steps={STEPS}
      intro={
        <div className="space-y-2">
          <Alert tone="warning">Delete the folder SAP inside {SAP_FOLDER_PARENT}.</Alert>
          <Alert tone="info">The folder is in <strong>{SAP_FOLDER_PARENT}</strong> for every SAP GUI version. If your PC has no folder named {SAP_FOLDER_PARENT} (a 32-bit Windows), look in <strong>Program Files</strong>.</Alert>
        </div>
      }
      footerNote="After the folder is deleted, go back to the previous page and answer the question."
    />
  );
}
