"use client";

// components/raise/guide/ChromeHistoryGuideModal.tsx
//
// "How to clear Google Chrome's history completely" in 2 pictures (Ctrl+H → Delete browsing data → All time → Delete data).
// The screenshots are from a current Chrome; the note at the top says what is different on an older Chrome (e.g. 109 on Windows 7). Names, sites and the signed-in profile in the pictures are blurred.
// Pictures: public/images/history-guide/. Use: <ChromeHistoryGuideModal open={open} onOpenChange={setOpen} />. Only data; the layout lives in StepGuideModal.

import { Eraser, Info } from "lucide-react";
import { KeyCap } from "@/components/ui";
import { StepGuideModal } from "./StepGuideModal";
import type { GuideStep } from "./types";
import { ENLARGE_HINT } from "./hints";

const STEPS: GuideStep[] = [
  {
    step: 1,
    title: "Open History and Delete Browsing Data",
    badgeClass:
      "bg-gradient-to-br from-cyan-500 to-teal-600 text-white ring-2 ring-cyan-300/70 dark:ring-cyan-400/50",
    imageSrc: "/images/history-guide/step-1-history-page.jpg",
    imageAlt:
      "Google Chrome History page (chrome://history) with Delete browsing data highlighted in the left list",
    imageWidth: 1813,
    imageHeight: 800,
    base: "dark",
    marks: [
      { x: 2, y: 226, w: 270, h: 54 },
    ],
    caption: (
      <>
        With <strong>Google Chrome open</strong>, press <KeyCap size="sm">Ctrl</KeyCap> +{" "}
        <KeyCap size="sm">H</KeyCap> together. The History page opens. On the left, click{" "}
        <span className="rounded bg-cyan-500/18 px-1.5 py-0.5 font-bold text-cyan-800 dark:text-cyan-300">
          Delete browsing data
        </span>
        .
      </>
    ),
  },
  {
    step: 2,
    title: "Choose All Time and Delete Data",
    badgeClass:
      "bg-gradient-to-br from-rose-500 to-pink-600 text-white ring-2 ring-rose-300/70 dark:ring-rose-400/50",
    imageSrc: "/images/history-guide/step-2-delete-browsing-data.jpg",
    imageAlt:
      "Delete browsing data box with All time selected, the six boxes ticked and the Delete data button highlighted",
    imageWidth: 563,
    imageHeight: 647,
    base: "dark",
    marks: [
      { x: 314, y: 61, w: 97, h: 39 },
      { x: 19, y: 113, w: 514, h: 419, pointer: false },
      { x: 425, y: 577, w: 122, h: 49 },
    ],
    caption: (
      <>
        At the top choose{" "}
        <span className="rounded bg-rose-500/18 px-1.5 py-0.5 font-bold text-rose-800 dark:text-rose-300">
          All time
        </span>
        . Every box inside the red frame must be ticked: Browsing history, Cookies and other site
        data, Cached images and files, Download history, Site settings and Hosted app data. Do not
        tick Passwords or Autofill (they are under Show more). Then click{" "}
        <span className="rounded bg-rose-500/18 px-1.5 py-0.5 font-bold text-rose-800 dark:text-rose-300">
          Delete data
        </span>
        , wait until it finishes and close Chrome completely.
      </>
    ),
  },
];

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const chromeHistoryPictures = () => STEPS.map((s) => s.imageSrc);

export function ChromeHistoryGuideModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <StepGuideModal
      open={open}
      onOpenChange={onOpenChange}
      title="Clear Chrome History Completely"
      icon={<Eraser className="size-5" />}
      description={`Follow the 2 visual steps below. ${ENLARGE_HINT}`}
      steps={STEPS}
      widthClass="w-[min(72rem,calc(100vw-1.5rem))]"
      intro={
        <div className="flex gap-2.5 rounded-2xl border border-amber-500/45 bg-amber-500/10 px-3.5 py-2.5 text-[0.8125rem] leading-relaxed text-ink dark:border-amber-400/40 dark:bg-amber-950/25">
          <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
          <p>
            <strong>Older Google Chrome (for example on Windows 7)</strong> looks a little different.
            The left link and the box are called <strong>Clear browsing data</strong> and the box has
            two tabs. Click the <strong>Advanced</strong> tab, pick{" "}
            <strong>All time</strong> in the <strong>Time range</strong> list, tick the same six
            items as in the picture below, leave <strong>Passwords</strong> and{" "}
            <strong>Autofill</strong> unticked, and click <strong>Clear data</strong>.
          </p>
        </div>
      }
      footerNote="Wait until it finishes, close Chrome completely, open it again and go to www.dsp.com."
    />
  );
}
