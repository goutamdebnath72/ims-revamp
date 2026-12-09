// lib/notice-rules.ts
//
// THE RULES OF THE SMALL MESSAGES that appear in a corner of the screen ("Incident updated", "New incident raised"). Pure, so tests can pin them.
// How long a message stays depends on what it says: good news goes quickly, an error stays long enough to be read, and a message that asks for a decision-free glance (info) sits in between.

export type NoticeTone = "success" | "info" | "warning" | "error";

export const NOTICE_TONES: readonly NoticeTone[] = ["success", "info", "warning", "error"];

/** How long each kind of message stays (milliseconds). */
export const NOTICE_MS: Record<NoticeTone, number> = { success: 5000, info: 7000, warning: 9000, error: 12000 };

/** A message with no title still needs a name for screen readers. */
export const NOTICE_NAME: Record<NoticeTone, string> = { success: "Done", info: "Notice", warning: "Warning", error: "Error" };

/** Errors and warnings interrupt a screen reader at once ("alert"); the rest wait their turn ("status"). */
export const noticeRole = (tone: NoticeTone): "alert" | "status" => (tone === "error" || tone === "warning" ? "alert" : "status");

/** A tone from whatever a caller passed, so a wrong word never breaks the screen. */
export const toneOf = (value: unknown): NoticeTone => (NOTICE_TONES as readonly unknown[]).includes(value) ? (value as NoticeTone) : "success";

/** The same message shown twice in a row is shown once: the key two messages share when they are the same. */
export const noticeKey = (tone: NoticeTone, title: string | undefined, message: string) => `${tone}|${(title ?? "").trim()}|${message.trim()}`;
