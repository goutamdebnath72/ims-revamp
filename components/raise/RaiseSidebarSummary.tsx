"use client";

import * as React from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { panelGlassClass } from "@/components/raise/constants";
import type {
  ChecklistItem,
  RaiseIncidentFormData,
} from "@/components/raise/types";
import type { UserSummaryDTO } from "@/lib/types";
import { incidentTypeLabel } from "@/lib/list-options";

export interface RaiseSidebarSummaryProps {
  userName?: string | null;
  userTicketNo?: string;
  userDepartment?: string | null;
  isExecutive: boolean;
  isAdmin: boolean;
  raiseFor: "self" | "other";
  foundUser: UserSummaryDTO | null;
  checklistItems: ChecklistItem[];
  formData: RaiseIncidentFormData;
  selectedDeptName: string;
}

export function RaiseSidebarSummary({
  userName,
  userTicketNo,
  userDepartment,
  isExecutive,
  isAdmin,
  raiseFor,
  foundUser,
  checklistItems,
  formData,
  selectedDeptName,
}: RaiseSidebarSummaryProps) {
  const completedCount = checklistItems.filter((i) => i.done).length;
  const progressPct = Math.round(
    (completedCount / Math.max(1, checklistItems.length)) * 100
  );

  return (
    <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-[5.75rem]">
      {/* Requestor Card */}
      <div className={panelGlassClass}>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-primary-400/75 to-transparent"
        />
        <div className="relative flex items-center gap-3 border-b border-sky-500/15 pb-4 dark:border-sky-400/15">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary-500 to-sky-600 font-heading text-base font-extrabold text-white shadow-sm">
            {userName ? userName.charAt(0).toUpperCase() : "U"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-ink-soft">
              Requestor Profile
            </p>
            <p className="truncate font-heading text-[1rem] font-bold text-ink">
              {userName?.toUpperCase() || "Authorized User"}
            </p>
          </div>
          {userTicketNo && (
            <span className="shrink-0 rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 font-mono text-[0.75rem] font-bold text-sky-700 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-300">
              #{userTicketNo}
            </span>
          )}
        </div>

        <dl className="relative mt-4 space-y-2.5 text-[0.8125rem]">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-soft">Contact Rule</dt>
            <dd className="font-semibold text-ink">
              {isExecutive
                ? "Executive CUG (10-digit)"
                : "5-digit PAX (starts with 4) or Exec CUG"}
            </dd>
          </div>
          {userDepartment && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-soft">Home Dept</dt>
              <dd className="truncate font-semibold text-ink">
                {userDepartment}
              </dd>
            </div>
          )}
          {isAdmin && raiseFor === "other" && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-primary-500/20 bg-primary-500/8 px-3 py-2">
              <dt className="font-medium text-ink-soft">Raising For</dt>
              <dd className="truncate font-bold text-primary-700 dark:text-sky-300">
                {foundUser ? foundUser.name : "Pending lookup"}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Live Ticket Readiness & Preview Card */}
      <div className={panelGlassClass}>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent"
        />

        <div className="relative flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4.5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-heading text-[0.95rem] font-bold text-ink">
              Readiness Checklist
            </h3>
          </div>
          <Badge tone={progressPct === 100 ? "success" : "info"}>
            {completedCount}/{checklistItems.length}
          </Badge>
        </div>

        <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              progressPct === 100
                ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                : "bg-gradient-to-r from-primary-500 to-cyan-400"
            )}
            style={{ width: `${Math.max(6, progressPct)}%` }}
          />
        </div>

        <ul className="relative mt-4 space-y-2">
          {checklistItems.map((item) => (
            <li
              key={item.label}
              className="flex items-center justify-between gap-2 text-[0.8125rem]"
            >
              <span
                className={cn(
                  "font-medium transition-colors",
                  item.done ? "text-ink" : "text-ink-soft"
                )}
              >
                {item.label}
              </span>
              {item.done ? (
                <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="size-4 shrink-0 text-ink-soft/40" />
              )}
            </li>
          ))}
        </ul>

        <div className="relative mt-4 space-y-2 border-t border-sky-500/15 pt-4 text-[0.75rem] dark:border-sky-400/15">
          <p className="font-bold uppercase tracking-wider text-ink-soft">
            Live Preview
          </p>
          <div className="tile space-y-1.5 rounded-2xl p-3 dark:bg-white/[0.04]">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="primary">
                {formData.incidentType ? incidentTypeLabel(formData.incidentType) : "No Type"}
              </Badge>
              <Badge
                tone={
                  formData.priority === "High"
                    ? "danger"
                    : formData.priority === "Medium"
                      ? "warning"
                      : "info"
                }
              >
                {formData.priority} Priority
              </Badge>
            </div>
            <p className="truncate font-heading text-[0.875rem] font-bold text-ink">
              {formData.jobTitle.trim() || "Untitled Incident"}
            </p>
            <p className="flex items-center gap-1.5 truncate text-ink-soft">
              <Building2 className="size-3.5 shrink-0" />
              <span>
                {selectedDeptName || "Department pending"}
                {formData.location.trim()
                  ? ` · ${formData.location.trim()}`
                  : ""}
              </span>
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
