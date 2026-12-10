"use client";

// components/raise/AreaPaxField.tsx
// FOR EXECUTIVES ONLY (their contact number is a CUG, which reaches only themselves): an OPTIONAL PAX of the affected area, so that the admin or a vendor can talk to the people there. Nothing is filled in for them. When a number is typed, a box appears:
// the executive confirms that the PAX is working and somebody there can be reached (many PAX numbers are dead), and without the tick the number is refused. The numbers the directory knows for the location are on the chevron. Rules: lib/raise-area-pax.ts.
import * as React from "react";
import { Phone } from "lucide-react";
import { SuggestInput } from "@/components/ui";
import { cn } from "dsp-shared/cn";

export interface AreaPaxFieldProps {
  value: string;
  confirmed: boolean;
  onValue: (value: string) => void;
  onConfirmed: (confirmed: boolean) => void;
  /** The numbers the PAX directory holds for the department at this location (offered, never filled in). */
  suggestions: string[];
  /** The one problem to show (a wrong shape under the box, a missing tick under the tick). */
  error?: string;
  disabled?: boolean;
}

export function AreaPaxField({ value, confirmed, onValue, onConfirmed, suggestions, error, disabled }: AreaPaxFieldProps) {
  const given = value.trim() !== "";
  const tickProblem = given && !confirmed ? error : undefined;
  const shapeProblem = tickProblem ? undefined : error;
  const hintId = React.useId();
  return (
    <div className="mt-5">
      <label htmlFor="raise-area-pax" className="text-sm font-semibold text-ink">
        PAX of the affected area <span className="font-medium text-ink-soft">(optional)</span>
      </label>
      <p id={hintId} className="mb-1.5 mt-0.5 text-[0.8125rem] leading-snug text-ink-soft">
        If people at that place can be reached on a PAX, give it here, so that the admin or the vendor can talk to them.
      </p>
      <SuggestInput
        id="raise-area-pax"
        name="areaPax"
        inputMode="numeric"
        maxLength={5}
        disabled={disabled}
        aria-describedby={hintId}
        placeholder="5 digit PAX (4xxxx)"
        value={value}
        onChange={(e) => onValue(e.target.value.replace(/\D/g, ""))}
        error={shapeProblem}
        icon={<Phone className="size-4" />}
        suggestions={suggestions}
        onPick={(p) => onValue(p)}
        suggestionsLabel="PAX numbers of this location"
      />
      {given && (
        <>
          <label
            className={cn(
              "mt-2.5 flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition",
              confirmed
                ? "border-emerald-500/45 bg-emerald-500/10 text-ink dark:border-emerald-400/45 dark:bg-emerald-500/12"
                : tickProblem
                  ? "border-red-500/50 bg-red-500/8 text-ink"
                  : "border-line bg-white/70 text-ink/90 hover:border-primary-500/40 dark:bg-white/[0.04]"
            )}
          >
            <input type="checkbox" name="areaPaxConfirmed" checked={confirmed} onChange={(e) => onConfirmed(e.target.checked)} disabled={disabled} className="mt-0.5 size-4 shrink-0 cursor-pointer accent-sky-500" />
            <span className="text-[0.8125rem] font-semibold leading-snug">I confirm that this PAX is working, and somebody there can be reached on it.</span>
          </label>
          {tickProblem && <p role="alert" className="mt-1.5 text-[0.75rem] font-semibold text-red-600 dark:text-red-400">{tickProblem}</p>}
        </>
      )}
    </div>
  );
}
