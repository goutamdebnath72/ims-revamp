"use client";

// components/guide/GuideButton.tsx
//
// The round "?" button at the top right of every signed-in page (my request, 2026-12-31). It opens the IMS user guide (components/guide/UserGuide.tsx), which is downloaded only when the button is first pressed (or when the pointer first reaches it, or when the browser is idle).
// It stands to the left of the light/dark switch, the same height as the account button. All sizes are rem.

import * as React from "react";
import { CircleHelp } from "lucide-react";
import { lazyModal } from "@/components/raise/shared/lazyModal";

const UserGuide = lazyModal<{ open: boolean; onOpenChange: (open: boolean) => void; initialTab?: string }>(() => import("./UserGuide").then((m) => m.default));

export default function GuideButton() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onPointerEnter={() => UserGuide.preload()}
        aria-label="Open the user guide"
        title="User guide"
        data-guide-button
        className="dsp-tap grid size-10 shrink-0 place-items-center rounded-full border border-line bg-card-solid/70 text-ink-soft transition-colors hover:bg-primary-500/12 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500"
      >
        <CircleHelp className="size-5" aria-hidden />
      </button>
      <UserGuide open={open} onOpenChange={setOpen} />
    </>
  );
}
