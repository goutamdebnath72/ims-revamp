"use client";

// components/incident/details/GroupIdMark.tsx
//
// THE GROUP'S SAP SIGN-IN ID, MADE TO STAND OUT (my rule, 2026-12-23: in an SAP password incident of a group user the ID the person typed is the one thing the administrator must not have to hunt for). One mark, used by the top of the page (size "hero")
// and by the SAP step of "How this incident was raised" (size "story"). Pressing it copies the ID, the same way the incident number copies.
import * as React from "react";
import { Copy, UsersRound } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { copyText } from "@/lib/clipboard";
import { NotificationContext } from "@/context/NotificationContext";

const SIZE = {
  hero: "gap-2.5 py-1.5 pl-1.5 pr-3.5 text-lg",
  story: "gap-3 py-2 pl-2 pr-4 text-2xl",
} as const;

export function GroupIdMark({ loginId, size }: { loginId: string; size: keyof typeof SIZE }) {
  const { showNotification } = React.useContext(NotificationContext);
  if (!loginId) return null;
  const copy = async () => {
    const ok = await copyText(loginId);
    showNotification(ok ? { title: "Copied!", message: `Group SAP ID ${loginId} copied to clipboard.` } : { title: "Not copied", message: `Your browser blocked copying. The group SAP ID is ${loginId}.` }, ok ? "success" : "error");
  };
  return (
    <button
      type="button"
      onClick={copy}
      title="Copy the group SAP ID"
      className={cn(
        "press inline-flex cursor-pointer items-center rounded-2xl border border-violet-500/50 bg-gradient-to-br from-violet-500/20 via-violet-500/10 to-fuchsia-500/10 text-left shadow-[0_0.5rem_1.5rem_-0.9rem_rgb(139_92_246/0.8)] transition hover:border-violet-500/80 hover:from-violet-500/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-violet-400/55",
        SIZE[size],
      )}
    >
      <span aria-hidden className="grid size-[2.25em] shrink-0 place-items-center rounded-xl bg-violet-600 text-white shadow-[0_0.375rem_1rem_-0.375rem_rgb(124_58_237/0.9)] dark:bg-violet-500 [&>svg]:size-[1.15em]">
        <UsersRound />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[0.625rem] font-extrabold uppercase tracking-[0.16em] text-violet-800 dark:text-violet-300">Group SAP ID</span>
        <span className="break-all font-mono font-extrabold tracking-wider text-ink">{loginId.toLowerCase()}</span>
      </span>
      <Copy className="ml-1 size-[0.8em] shrink-0 text-violet-700/80 dark:text-violet-300/80" aria-hidden />
      <span className="sr-only">Copy the group SAP ID</span>
    </button>
  );
}
