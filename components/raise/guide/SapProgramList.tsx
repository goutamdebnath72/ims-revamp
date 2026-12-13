// components/raise/guide/SapProgramList.tsx
//
// THE SAP PROGRAMS TO UNINSTALL, as a numbered list that is easy to follow (the names come from lib/sap-gui.ts SAP_PROGRAMS_WIN7, the exact words of the Windows list). Used by the step of the SAP GUI Installation check and by its pop-up (SapProgramsGuideModal), so both always show the same names.
// Each row: a number, the NAME in bold, and the PUBLISHER (the column that tells these rows from the Microsoft ones with the same words).

import type * as React from "react";
import { SAP_PROGRAM_750_EXAMPLE, SAP_PROGRAMS_STARTS_WITH_SAP_RULE, SAP_PROGRAMS_WIN7, sapMayHaveEarlier750or770 } from "@/lib/sap-gui";
import type { WindowsVersion } from "@/lib/windows-version";

/** What an earlier SAP GUI 7.50 / 7.70 leaves: no fixed name, one rule (one program, very rarely two). */
function StartsWithSapRule() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-rose-500/35 bg-rose-500/[0.07] px-3 py-2.5 dark:border-rose-400/35 dark:bg-rose-500/10">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-500 to-pink-600 text-[0.6875rem] font-extrabold text-white shadow-sm">SAP</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.875rem] font-extrabold leading-snug text-ink">{SAP_PROGRAMS_STARTS_WITH_SAP_RULE}</span>
        <span className="block text-[0.75rem] text-ink-soft">For example <strong>{SAP_PROGRAM_750_EXAMPLE.name}</strong> (or 7.70). Very rarely there are two, one after the other in the list.</span>
      </span>
      <span className="shrink-0 rounded-lg border border-line bg-panel/80 px-2 py-1 text-[0.6875rem] font-bold text-ink-soft">
        Publisher: <span className="text-ink">{SAP_PROGRAM_750_EXAMPLE.publisher}</span>
      </span>
    </div>
  );
}

/** What an earlier SAP GUI 7.30 leaves: these four programs, by their exact names. */
function NamedPrograms() {
  return (
    <ol className="grid gap-2" aria-label="Programs to uninstall, one after another">
      {SAP_PROGRAMS_WIN7.map((p, i) => (
        <li key={p.name} className="flex items-center gap-3 rounded-xl border border-rose-500/35 bg-rose-500/[0.07] px-3 py-2 dark:border-rose-400/35 dark:bg-rose-500/10">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-500 to-pink-600 text-[0.8125rem] font-extrabold text-white shadow-sm">{i + 1}</span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-[0.875rem] font-extrabold leading-snug text-ink">{p.name}</span>
            {p.note && <span className="block text-[0.75rem] text-ink-soft">{p.note}</span>}
          </span>
          <span className="shrink-0 rounded-lg border border-line bg-panel/80 px-2 py-1 text-[0.6875rem] font-bold text-ink-soft">
            Publisher: <span className="text-ink">{p.publisher}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.08em] text-ink-soft">{title}</p>
      {children}
    </div>
  );
}

/** Windows 7: the four named programs (it can only have had 7.30). Windows 8 / 10 / 11: any of the three versions may have been there, so BOTH are shown, each under the version that leaves it. */
export function SapProgramList({ os = "win7" }: { os?: WindowsVersion }) {
  if (!sapMayHaveEarlier750or770(os)) return <NamedPrograms />;
  return (
    <div className="space-y-3">
      <Group title="Earlier SAP GUI 7.50 or 7.70">
        <StartsWithSapRule />
      </Group>
      <Group title="Earlier SAP GUI 7.30">
        <NamedPrograms />
      </Group>
    </div>
  );
}
