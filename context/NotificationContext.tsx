"use client";

// context/NotificationContext.tsx
//
// THE ONE WAY THE APP TELLS THE PERSON SOMETHING in a corner of the screen: showNotification({ title, message }, "success" | "info" | "warning" | "error").
// The rules (how long, which are urgent, what counts as the same message) are lib/notice-rules.ts; the card is components/ui/Notice.tsx; react-hot-toast only stacks, times and removes them (its <Toaster /> is in app/providers.tsx).
import * as React from "react";
import toast from "react-hot-toast";
import { Notice } from "@/components/ui/Notice";
import { NOTICE_MS, noticeKey, toneOf, type NoticeTone } from "@/lib/notice-rules";

export interface NotificationPayload {
  title?: string;
  message: string;
}

export interface NotificationContextValue {
  showNotification: (payload: NotificationPayload, severity?: NoticeTone) => void;
}

export const NotificationContext = React.createContext<NotificationContextValue>({
  showNotification: () => {},
});

/** Shows one message. The same message shown again replaces its earlier card (the id is its key) instead of piling up. */
export function notify({ title, message }: NotificationPayload, severity?: NoticeTone) {
  const tone = toneOf(severity);
  const durationMs = NOTICE_MS[tone];
  toast.custom(
    (t) => <Notice tone={tone} title={title} message={message} durationMs={durationMs} visible={t.visible} onClose={() => toast.dismiss(t.id)} />,
    { id: noticeKey(tone, title, message), duration: durationMs },
  );
}

const VALUE: NotificationContextValue = { showNotification: notify };

export default function NotificationProvider({ children }: { children: React.ReactNode }) {
  return <NotificationContext.Provider value={VALUE}>{children}</NotificationContext.Provider>;
}
