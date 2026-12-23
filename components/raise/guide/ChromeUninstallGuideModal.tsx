"use client";

// components/raise/guide/ChromeUninstallGuideModal.tsx
//
// "How to uninstall Google Chrome" in 3 pictures. The guide itself is components/raise/guide/InstalledProgramsGuideModal.tsx (shared with the SAP GUI Installation check); this only says what to look for.
// To use it: <ChromeUninstallGuideModal open={open} onOpenChange={setOpen} />.

import { InstalledProgramsGuideModal, installedProgramsPictures, type ProgramToRemove } from "./InstalledProgramsGuideModal";

const CHROME: ProgramToRemove = {
  title: "Uninstall Google Chrome",
  find: "Google Chrome",
  target: "Google Chrome",
  after: (
    <>
      If it asks, tick <strong>Also delete your browsing data</strong> and confirm.
    </>
  ),
  footerNote: "After Chrome is removed, go back to the previous page and install it again.",
};

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const chromeUninstallPictures = () => installedProgramsPictures({ program: CHROME });

export function ChromeUninstallGuideModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return <InstalledProgramsGuideModal open={open} onOpenChange={onOpenChange} program={CHROME} />;
}
