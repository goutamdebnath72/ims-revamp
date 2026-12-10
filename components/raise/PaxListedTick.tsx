// components/raise/PaxListedTick.tsx
// The optional tick under the Contact Number box when a department PAX was typed that the directory does not offer for the place: "this PAX is listed in the PAX directory". Ticked, the number is also recorded for the place (offered to the next person, compared with the master directory);
// unticked, it only goes with this incident. Rules: lib/raise-pax-listed.ts.
import * as React from "react";
import { cn } from "dsp-shared/cn";

export function PaxListedTick({ checked, onChange, disabled }: { checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return (
    <label
      className={cn(
        "mt-2.5 flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition",
        checked ? "border-emerald-500/45 bg-emerald-500/10 text-ink dark:border-emerald-400/45 dark:bg-emerald-500/12" : "border-line bg-white/70 text-ink/90 hover:border-primary-500/40 dark:bg-white/[0.04]"
      )}
    >
      <input type="checkbox" name="paxListed" checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled} className="mt-0.5 size-4 shrink-0 cursor-pointer accent-sky-500" />
      <span className="text-[0.8125rem] leading-snug">
        <span className="font-semibold">This PAX is listed in the PAX directory</span> <span className="font-medium text-ink-soft">(optional)</span>
        <span className="mt-0.5 block text-ink-soft">Tick it only if you are sure the number is right for this place. It then helps the next person raising an incident here.</span>
      </span>
    </label>
  );
}
