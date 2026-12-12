"use client";

// components/incident/SpAdminTag.tsx
// THE SMALL TAG ON A LIST ROW of an incident an admin has handed to the SP Admin (lib/sp-admin-referral.ts): the SP Admin reads "Referred to you by an admin" in amber, so it stands out among the rest; the admin reads "With SP Admin". Nobody else gets one. Reads the signed-in person itself, like OnBehalfTag.
import * as React from "react";
import { useSession } from "next-auth/react";
import { Forward } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { USER_ROLES } from "@/lib/constants";
import { isReferredToSpAdmin } from "@/lib/sp-admin-referral";

export function SpAdminTag({ incident, className }: { incident: { assignedTeam?: string | null }; className?: string }) {
  const { data: session } = useSession();
  const role = session?.user?.role;
  if ((role !== USER_ROLES.SYS_ADMIN && role !== USER_ROLES.ADMIN) || !isReferredToSpAdmin(incident)) return null;
  const mine = role === USER_ROLES.SYS_ADMIN;
  const text = mine ? "Referred to you by an admin" : "With SP Admin";
  return (
    <span title={text} className={cn("inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[0.7rem] font-bold leading-tight", mine ? "border-amber-500/55 bg-amber-500/20 text-amber-900 dark:text-amber-200" : "border-violet-500/35 bg-violet-500/10 text-violet-800 dark:text-violet-300", className)}>
      <Forward className="size-3 shrink-0" aria-hidden />
      <span className="truncate">{text}</span>
    </span>
  );
}
