"use client";

// components/incident/OnBehalfTag.tsx
//
// THE SMALL MARK in a list row (recent incidents, search results) of an incident raised on somebody's behalf: for the affected person, in amber, "Raised for you by NAME"; for the person who raised it, "On behalf of NAME". Nothing for an ordinary incident.
// It reads the signed-in person itself, so a list only has to say <OnBehalfTag incident={i} />.
import * as React from "react";
import { UsersRound } from "lucide-react";
import { useSession } from "next-auth/react";
import { affectedLabel, onBehalfView, type OnBehalfTarget } from "@/lib/on-behalf";
import { cn } from "dsp-shared/cn";

export function OnBehalfTag({ incident, className }: { incident: OnBehalfTarget; className?: string }) {
  const { data: session } = useSession();
  const view = onBehalfView(session?.user, incident);
  if (!view) return null;
  const mine = view.kind === "for-you";
  const text =
    view.kind === "for-you" ? `Raised for you by ${view.by.name}`
    : view.kind === "by-you" ? `On behalf of ${affectedLabel(view.forWhom)}`
    : view.kind === "caller-by-you" ? `Caller: ${view.caller}`
    : view.kind === "caller" ? `${view.by.name} for ${view.caller}`
    : `${view.by.name} for ${affectedLabel(view.forWhom)}`;
  return (
    <span title={text} className={cn("inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[0.7rem] font-bold leading-tight", mine ? "border-amber-500/50 bg-amber-500/20 text-amber-900 dark:text-amber-200" : "border-primary-500/30 bg-primary-500/10 text-primary-800 dark:text-primary-300", className)}>
      <UsersRound className="size-3 shrink-0" aria-hidden />
      <span className="truncate">{text}</span>
    </span>
  );
}
