"use client";

// components/raise/biometric/OtpSpamGuideModal.tsx
//
// "Find the missing OTP in Google Messages > Spam and blocked" in 2 pictures. Only data: the layout, zoom and red marks live in the shared guide pieces (components/raise/guide).

import * as React from "react";
import { MessageSquareWarning } from "lucide-react";
import { StepGuideModal } from "@/components/raise/guide/StepGuideModal";
import type { GuideStep } from "@/components/raise/guide/types";
import { ENLARGE_HINT } from "@/components/raise/guide/hints";

const OTP_STEPS: GuideStep[] = [
  {
    step: 1,
    title: "Tap User Profile Icon",
    badgeClass:
      "bg-gradient-to-br from-sky-500 to-blue-600 text-white ring-2 ring-sky-300/70 dark:ring-sky-400/50",
    imageSrc: "/images/biometric-guide/sms-step-1-profile-icon.jpg",
    imageAlt:
      "Google Messages home screen with privacy-blurred messages highlighting top-right user profile icon",
    imageWidth: 502,
    imageHeight: 1024,
    base: "dark",
    marks: [{ x: 422, y: 340, w: 76, h: 76, round: true }],
    caption: (
      <>
        Open your SMS app (<strong>Google Messages</strong>) and tap the{" "}
        <span className="rounded bg-sky-500/18 px-1.5 py-0.5 font-bold text-sky-800 dark:text-sky-300">
          Profile Icon
        </span>{" "}
        at the top right (inside the red circle in the picture).
      </>
    ),
  },
  {
    step: 2,
    title: 'Open "Spam and blocked"',
    badgeClass:
      "bg-gradient-to-br from-amber-500 to-orange-500 text-white ring-2 ring-amber-300/70 dark:ring-amber-400/50",
    imageSrc: "/images/biometric-guide/sms-step-2-spam-blocked.jpg",
    imageAlt:
      "Google Messages account menu with privacy-blurred account info highlighting Spam and blocked option",
    imageWidth: 502,
    imageHeight: 1024,
    base: "dark",
    marks: [{ x: 13, y: 527, w: 476, h: 88 }],
    caption: (
      <>
        Tap{" "}
        <span className="rounded bg-amber-500/18 px-1.5 py-0.5 font-bold text-amber-800 dark:text-amber-300">
          Spam and blocked
        </span>{" "}
        (inside the red frame). If you see the Biometric OTP message inside, tap it once and select{" "}
        <span className="rounded bg-emerald-500/18 px-1.5 py-0.5 font-bold text-emerald-800 dark:text-emerald-300">
          Report as safe / Not spam
        </span>{" "}
        so it moves to your Inbox permanently.
      </>
    ),
  },
];

/** The pictures of this window (lib/warm-pictures.ts fetches them before the window is opened). */
export const otpSpamPictures = () => OTP_STEPS.map((s) => s.imageSrc);

export interface OtpSpamGuideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OtpSpamGuideModal({ open, onOpenChange }: OtpSpamGuideModalProps) {
  return (
    <StepGuideModal
      open={open}
      onOpenChange={onOpenChange}
      title={<>Find Missing OTP in SMS &ldquo;Spam and blocked&rdquo;</>}
      icon={<MessageSquareWarning className="size-5" />}
      description={`Follow the 2 visual steps below inside Google Messages on your mobile phone. ${ENLARGE_HINT}`}
      steps={OTP_STEPS}
      natural={false}
      gridClass="grid-cols-1 sm:grid-cols-2"
    />
  );
}
