"use client";

import * as React from "react";
import Image from "next/image";
import { Maximize2, MessageSquareWarning, X } from "lucide-react";
import {
  Button,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui";
import { cn } from "@/lib/cn";

interface OtpStep {
  step: number;
  title: string;
  badgeClass: string;
  imageSrc: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  caption: React.ReactNode;
}

const OTP_STEPS: OtpStep[] = [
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
    caption: (
      <>
        Open your SMS app (<strong>Google Messages</strong>) and tap the{" "}
        <span className="rounded bg-sky-500/18 px-1.5 py-0.5 font-bold text-sky-800 dark:text-sky-300">
          Profile Icon
        </span>{" "}
        at the top right (inside the orange circle in the picture).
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
    caption: (
      <>
        Tap{" "}
        <span className="rounded bg-amber-500/18 px-1.5 py-0.5 font-bold text-amber-800 dark:text-amber-300">
          Spam and blocked
        </span>{" "}
        (inside the orange frame). If you see the Biometric OTP message inside, tap it once and select{" "}
        <span className="rounded bg-emerald-500/18 px-1.5 py-0.5 font-bold text-emerald-800 dark:text-emerald-300">
          Report as safe / Not spam
        </span>{" "}
        so it moves to your Inbox permanently.
      </>
    ),
  },
];

export interface OtpSpamGuideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OtpSpamGuideModal({
  open,
  onOpenChange,
}: OtpSpamGuideModalProps) {
  const [zoomedStep, setZoomedStep] = React.useState<OtpStep | null>(null);

  return (
    <DialogRoot
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setZoomedStep(null);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="flex max-h-[94dvh] w-[min(64rem,calc(100vw-1.5rem))] flex-col overflow-hidden p-5 sm:p-6">
        <DialogHeader className="mb-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/35 dark:bg-amber-400/20 dark:text-amber-300">
              <MessageSquareWarning className="size-5" />
            </span>
            <div>
              <DialogTitle className="text-xl sm:text-2xl">
                Find Missing OTP in SMS &ldquo;Spam and blocked&rdquo;
              </DialogTitle>
              <DialogDescription>
                Follow the 2 visual steps below inside Google Messages on your
                mobile phone (click any screenshot to enlarge).
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1">
          {zoomedStep && (
            <div className="mb-4 rounded-2xl border border-primary-500/35 bg-slate-950/90 p-3.5 text-white shadow-lg">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-sky-300">
                  Step {zoomedStep.step}: {zoomedStep.title}
                </p>
                <button
                  type="button"
                  onClick={() => setZoomedStep(null)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <X className="size-3.5" />
                  Close Zoom
                </button>
              </div>
              <div className="flex justify-center overflow-auto rounded-xl bg-slate-900 p-2">
                <Image
                  src={zoomedStep.imageSrc}
                  alt={zoomedStep.imageAlt}
                  width={zoomedStep.imageWidth}
                  height={zoomedStep.imageHeight}
                  className="h-auto max-h-[62dvh] w-auto max-w-full rounded-lg object-contain"
                />
              </div>
              <p className="mt-2.5 text-center text-xs text-slate-200">
                {zoomedStep.caption}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 pb-1 sm:grid-cols-2">
            {OTP_STEPS.map((item) => {
              const isZoomed = zoomedStep?.step === item.step;
              return (
                <div
                  key={item.step}
                  className={cn(
                    "flex flex-col overflow-hidden rounded-2xl border bg-panel/80 p-3 transition",
                    isZoomed
                      ? "border-primary-500 ring-2 ring-primary-500/35"
                      : "border-line hover:border-primary-500/45"
                  )}
                >
                  <div className="mb-2.5 flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-2 text-[0.875rem] font-extrabold text-ink">
                      <span
                        className={cn(
                          "grid size-7 place-items-center rounded-full text-[0.8125rem] font-extrabold shadow-sm",
                          item.badgeClass
                        )}
                      >
                        {item.step}
                      </span>
                      {item.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomedStep(isZoomed ? null : item)}
                      title="Enlarge screenshot"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[0.75rem] font-semibold text-primary-600 hover:bg-primary-500/10 dark:text-sky-300"
                    >
                      <Maximize2 className="size-3.5" />
                      Zoom
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setZoomedStep(isZoomed ? null : item)}
                    className="group relative flex h-[24rem] w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-300/70 bg-slate-950 p-2 dark:border-slate-700 sm:h-[26rem]"
                  >
                    <Image
                      src={item.imageSrc}
                      alt={item.imageAlt}
                      width={item.imageWidth}
                      height={item.imageHeight}
                      className="h-auto max-h-full w-auto max-w-full rounded-md object-contain shadow-sm transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </button>

                  <p className="mt-3 text-[0.8125rem] leading-relaxed text-ink-soft">
                    {item.caption}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <DialogFooter className="mt-3 shrink-0 border-t border-line/60 pt-3">
          <DialogClose asChild>
            <Button type="button" variant="primary">
              Done Checking
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
