"use client";

// components/incident/details/SapAccountDetails.tsx
//
// THE SAP ACCOUNT STEP of "How this incident was raised" (SAP password incidents): for a group user the group's SAP ID first and large (GroupIdMark), then what its screen showed and what the person asks the administrator to do; for a single user the P/No. The line is read by lib/raise-journey.ts (parseSapAccount).
import { Lock } from "lucide-react";
import { parseSapAccount } from "@/lib/raise-journey";
import { GroupIdMark } from "./GroupIdMark";

export function SapAccountDetails({ line }: { line: string }) {
  const a = parseSapAccount(line);
  if (a.mode === "group") {
    return (
      <div className="space-y-3">
        <p className="text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-ink-soft">Group user: one shared SAP ID</p>
        <GroupIdMark loginId={a.loginId} size="story" />
        {a.screenStatus && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3">
            <Lock className="mt-0.5 size-5 shrink-0 text-rose-700 dark:text-rose-300" aria-hidden />
            <div className="min-w-0 text-[0.875rem] leading-relaxed">
              <p className="font-semibold text-ink">The person confirmed that the status bar at the bottom of the SAP sign-in screen now says the ID is locked.</p>
            </div>
          </div>
        )}
        {a.action && (
          <p className="text-[0.875rem] leading-relaxed">
            <span className="font-bold">The person asks you to: </span>
            <span className="text-ink-soft">{a.action}</span>
          </p>
        )}
      </div>
    );
  }
  if (a.mode === "single") {
    return (
      <p className="leading-relaxed">
        <strong>Single user</strong> (SAIL P/No: <strong>{a.pNo}</strong>)
      </p>
    );
  }
  return <p className="leading-relaxed">{a.raw}</p>;
}
