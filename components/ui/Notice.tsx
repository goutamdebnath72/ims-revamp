// components/ui/Notice.tsx
//
// ONE SMALL MESSAGE in the corner of the screen: a glass card with a coloured icon tile, an optional title, the text, a close button, and a thin bar that shows the time left (it pauses while the pointer is over the card, as the timer does).
// Written with no IMS imports besides cn, so it can move to dsp-shared. All sizes are rem; the width is the screen's, never more than 24 rem, so a phone gets the full width and a big monitor the same card.
import * as React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { NOTICE_NAME, noticeRole, type NoticeTone } from "@/lib/notice-rules";

const TONE: Record<NoticeTone, { tile: string; bar: string; icon: React.ReactNode }> = {
  success: { tile: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", bar: "bg-emerald-500", icon: <CheckCircle2 /> },
  info: { tile: "bg-primary-500/15 text-primary-700 dark:text-primary-300", bar: "bg-primary-500", icon: <Info /> },
  warning: { tile: "bg-amber-500/18 text-amber-700 dark:text-amber-300", bar: "bg-amber-500", icon: <AlertTriangle /> },
  error: { tile: "bg-red-500/15 text-red-700 dark:text-red-300", bar: "bg-red-500", icon: <AlertCircle /> },
};

export function Notice({ tone, title, message, durationMs, visible, onClose }: { tone: NoticeTone; title?: string; message: string; durationMs: number; visible: boolean; onClose: () => void }) {
  const t = TONE[tone];
  return (
    <div
      role={noticeRole(tone)}
      aria-atomic="true"
      className={cn(
        "glass group pointer-events-auto relative w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl motion-reduce:animate-none",
        visible ? "animate-[notice-in_0.38s_cubic-bezier(0.16,1,0.3,1)_both]" : "animate-[notice-out_0.22s_ease-in_both]",
      )}
    >
      <div className="flex items-start gap-3 p-3.5 pr-10">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl [&>svg]:size-[1.15rem]", t.tile)} aria-hidden>{t.icon}</span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="font-heading text-sm font-bold leading-snug text-ink">{title || NOTICE_NAME[tone]}</p>
          <p className="mt-0.5 break-words text-[0.8125rem] leading-snug text-ink-soft">{message}</p>
        </div>
      </div>
      <button type="button" onClick={onClose} aria-label="Dismiss this message" className="dsp-tap press absolute right-2 top-2 grid size-7 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-primary-500/12 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500">
        <X className="size-4" aria-hidden />
      </button>
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-[0.1875rem] bg-line">
        <span className={cn("block h-full origin-left group-hover:[animation-play-state:paused] motion-reduce:hidden", t.bar)} style={{ animation: `notice-bar ${durationMs}ms linear both` }} />
      </span>
    </div>
  );
}
